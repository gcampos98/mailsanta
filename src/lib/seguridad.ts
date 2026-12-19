/**
 * Utilidades de seguridad para las rutas API:
 *  - Límite de frecuencia (rate limiting) en memoria por IP y global por instancia.
 *  - Obtención de la IP real del cliente detrás del front-end de Google (Cloud Run).
 *  - Lectura del cuerpo de la petición con tamaño máximo.
 *  - Verificación de origen (mismo sitio) para peticiones que modifican estado.
 *
 * Nota: el límite en memoria es por instancia de Cloud Run. Combínalo con
 * `--max-instances` para acotar el total, o con Cloud Armor si se usa un balanceador.
 */

// ---------------------------------------------------------------------------
// Rate limiting (ventana deslizante en memoria)
// ---------------------------------------------------------------------------

interface Ventana {
  marcas: number[];
}

const globalParaLimites = globalThis as unknown as {
  __limitesSanta?: Map<string, Ventana>;
};

const registros: Map<string, Ventana> =
  globalParaLimites.__limitesSanta ?? (globalParaLimites.__limitesSanta = new Map());

const MAX_CLAVES_REGISTRADAS = 10_000;

function enteroDesdeEnv(nombre: string, porDefecto: number): number {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isFinite(valor) && valor > 0 ? valor : porDefecto;
}

export const LIMITES = {
  /** Cartas permitidas por IP dentro de la ventana. */
  porIp: enteroDesdeEnv('LIMITE_CARTAS_POR_IP', 5),
  /** Duración de la ventana por IP (ms). */
  ventanaIpMs: enteroDesdeEnv('VENTANA_LIMITE_IP_SEGUNDOS', 600) * 1000,
  /** Cartas permitidas por instancia por minuto (protección de costos). */
  globalPorMinuto: enteroDesdeEnv('LIMITE_CARTAS_GLOBAL_POR_MINUTO', 30),
};

export interface ResultadoLimite {
  permitido: boolean;
  reintentarEnSegundos: number;
}

function consumir(clave: string, maximo: number, ventanaMs: number): ResultadoLimite {
  const ahora = Date.now();
  const desde = ahora - ventanaMs;

  let ventana = registros.get(clave);
  if (!ventana) {
    // Evita crecimiento ilimitado de memoria ante muchas IPs distintas
    if (registros.size >= MAX_CLAVES_REGISTRADAS) {
      purgarVencidos(ahora);
      if (registros.size >= MAX_CLAVES_REGISTRADAS) {
        const primera = registros.keys().next().value;
        if (primera !== undefined) registros.delete(primera);
      }
    }
    ventana = { marcas: [] };
    registros.set(clave, ventana);
  }

  ventana.marcas = ventana.marcas.filter((t) => t > desde);

  if (ventana.marcas.length >= maximo) {
    const masAntigua = ventana.marcas[0];
    return {
      permitido: false,
      reintentarEnSegundos: Math.max(1, Math.ceil((masAntigua + ventanaMs - ahora) / 1000)),
    };
  }

  ventana.marcas.push(ahora);
  return { permitido: true, reintentarEnSegundos: 0 };
}

function purgarVencidos(ahora: number) {
  const ventanaMaxima = Math.max(LIMITES.ventanaIpMs, 60_000);
  const vencidas: string[] = [];
  registros.forEach((ventana, clave) => {
    if (!ventana.marcas.some((t) => t > ahora - ventanaMaxima)) {
      vencidas.push(clave);
    }
  });
  vencidas.forEach((clave) => registros.delete(clave));
}

/** Aplica el límite global por instancia y el límite por IP. */
export function verificarLimiteFrecuencia(ip: string): ResultadoLimite {
  const global = consumir('__global__', LIMITES.globalPorMinuto, 60_000);
  if (!global.permitido) return global;
  return consumir(`ip:${ip}`, LIMITES.porIp, LIMITES.ventanaIpMs);
}

// ---------------------------------------------------------------------------
// IP del cliente
// ---------------------------------------------------------------------------

/**
 * En Cloud Run el front-end de Google AÑADE la IP real del cliente al final de
 * `X-Forwarded-For`; los valores anteriores los puede falsificar el cliente.
 * Si hay proxies confiables adicionales delante (p. ej. un balanceador externo),
 * indica cuántos con la variable `PROXIES_CONFIABLES`.
 */
export function obtenerIpCliente(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const partes = xff
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const saltos = enteroDesdeEnv('PROXIES_CONFIABLES', 0);
    const indice = partes.length - 1 - saltos;
    const ip = partes[Math.max(0, indice)];
    if (ip) return ip.slice(0, 64);
  }
  return request.headers.get('x-real-ip')?.slice(0, 64) || 'desconocida';
}

// ---------------------------------------------------------------------------
// Cuerpo con tamaño máximo
// ---------------------------------------------------------------------------

export class CuerpoDemasiadoGrandeError extends Error {}

/** Lee el cuerpo como texto cortando la lectura si supera `maxBytes`. */
export async function leerCuerpoLimitado(request: Request, maxBytes: number): Promise<string> {
  const declarado = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declarado) && declarado > maxBytes) {
    throw new CuerpoDemasiadoGrandeError();
  }

  if (!request.body) return '';

  const lector = request.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await lector.cancel().catch(() => undefined);
      throw new CuerpoDemasiadoGrandeError();
    }
    trozos.push(value);
  }

  const unido = new Uint8Array(total);
  let desplazamiento = 0;
  for (const trozo of trozos) {
    unido.set(trozo, desplazamiento);
    desplazamiento += trozo.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(unido);
}

// ---------------------------------------------------------------------------
// Origen de la petición
// ---------------------------------------------------------------------------

/**
 * Rechaza peticiones enviadas desde otros sitios web (si el navegador indica
 * `Origin`). Clientes sin `Origin` (curl, scripts) siguen sujetos al rate limit.
 */
export function esOrigenPermitido(request: Request): boolean {
  const origen = request.headers.get('origin');
  if (!origen) return true;

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    const url = new URL(origen);
    if (host && url.host === host) return true;
  } catch {
    return false;
  }

  const extra = (process.env.ORIGENES_PERMITIDOS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return extra.includes(origen);
}

// ---------------------------------------------------------------------------
// Saneamiento de texto
// ---------------------------------------------------------------------------

/** Elimina caracteres de control (salvo saltos de línea) y normaliza espacios. */
export function sanearTexto(valor: unknown, { multilinea = false } = {}): string {
  if (typeof valor !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const sinControl = valor.normalize('NFC').replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  const limpio = multilinea
    ? sinControl.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n')
    : sinControl.replace(/\s+/g, ' ');
  return limpio.trim();
}

/** Devuelve solo el primer nombre (nombre de pila) para mostrar públicamente. */
export function nombreDePila(nombre: string): string {
  const primero = nombre.trim().split(/\s+/)[0] ?? '';
  return primero.slice(0, 30) || 'Anónimo';
}

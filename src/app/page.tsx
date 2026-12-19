'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

interface PostalActual extends CartaReciente {
  cartaOriginal?: string;
}

const MAX_CARACTERES = 500;

const SUGERENCIAS_RAPIDAS = [
  'Este año me esforcé mucho y ayudé en casa.',
  'Deseo mucha salud, unión y alegría para toda mi familia.',
  'Me haría mucha ilusión recibir un buen libro de aventuras.',
  'Dejaré galletas recién horneadas y leche tibia junto al árbol.',
  'Mándale un abrazo enorme a Rodolfo y a todos los elfos del taller.',
];

type PestanaActiva = 'postal' | 'recientes';

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return 'Recién llegada';
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [carta, setCarta] = useState('');
  const [publicar, setPublicar] = useState(false);

  const [pestana, setPestana] = useState<PestanaActiva>('postal');
  const [enviando, setEnviando] = useState(false);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<PostalActual | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);

  const buzonRef = useRef<HTMLDivElement | null>(null);

  const cargarCartasRecientes = useCallback(async () => {
    setErrorHistorial(null);
    try {
      const res = await fetch('/api/cartas', { cache: 'no-store' });
      const data = (await res.json()) as { cartas?: CartaReciente[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo cargar el historial del buzón.');
      }
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch (err) {
      const mensaje =
        err instanceof Error ? err.message : 'No se pudieron consultar las cartas recientes.';
      setErrorHistorial(mensaje);
    } finally {
      setCargandoHistorial(false);
    }
  }, []);

  useEffect(() => {
    void cargarCartasRecientes();
  }, [cargarCartasRecientes]);

  function agregarSugerencia(frase: string) {
    setError(null);
    setCarta((prev) => {
      const base = prev.trim();
      if (!base) {
        return frase.slice(0, MAX_CARACTERES);
      }
      const separador = /[.!?]$/.test(base) ? ' ' : '. ';
      const combinado = `${base}${separador}${frase}`;
      if (combinado.length > MAX_CARACTERES) {
        return combinado.slice(0, MAX_CARACTERES);
      }
      return combinado;
    });
  }

  async function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError('Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla.');
      return;
    }

    if (cartaLimpia.length > MAX_CARACTERES) {
      setError(`Tu carta supera el límite de ${MAX_CARACTERES} caracteres.`);
      return;
    }

    setEnviando(true);
    setPestana('postal');

    // En pantallas móviles acerca suavemente la vista al buzón postal
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        buzonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }

    try {
      const pausaElfos = new Promise((resolve) => setTimeout(resolve, 750));
      const peticion = fetch('/api/carta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
          publicar,
        }),
      });

      const [res] = await Promise.all([peticion, pausaElfos]);
      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaReciente;
        publicada?: boolean;
        error?: string;
      };

      if (!res.ok || !data.respuesta) {
        throw new Error(data.error || 'No se pudo entregar la carta en este momento.');
      }

      const nuevaPostal: PostalActual = data.carta
        ? { ...data.carta, respuesta: data.respuesta, cartaOriginal: cartaLimpia }
        : {
            id: `${Date.now()}`,
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            respuesta: data.respuesta,
            createdAt: new Date().toISOString(),
            cartaOriginal: cartaLimpia,
          };

      setPostalActual(nuevaPostal);
      setCarta('');
      if (data.publicada) {
        void cargarCartasRecientes();
      }
    } catch (err) {
      const mensaje =
        err instanceof Error
          ? err.message
          : 'Ocurrió un inconveniente al conectar con el Polo Norte.';
      setError(mensaje);
    } finally {
      setEnviando(false);
    }
  }

  function seleccionarCartaReciente(seleccionada: CartaReciente) {
    setPostalActual(seleccionada);
    setPestana('postal');
  }

  const caracteresRestantes = MAX_CARACTERES - carta.length;
  const cercaDelLimite = caracteresRestantes <= 50;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Franja decorativa superior en rojo oscuro, dorado y verde pino */}
      <div
        className="h-2.5 w-full bg-gradient-to-r from-christmas-crimson via-christmas-gold to-christmas-pine shadow-sm"
        aria-hidden="true"
      />

      {/* Encabezado */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-4 sm:pt-10 sm:pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-christmas-gold/40 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-christmas-pine text-christmas-goldLight border border-christmas-gold/60 text-xs sm:text-sm font-semibold tracking-wide mb-2.5 shadow-sm">
              <span aria-hidden="true">🎄</span>
              <span>Servicio Postal Expreso del Polo Norte</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-christmas-crimson tracking-tight">
              La Correspondencia de Santa
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-christmas-sepia max-w-2xl">
              Escribe tus deseos navideños en papel de honor y recibe al instante una postal firmada desde el taller de Santa Claus.
            </p>
          </div>

          <div className="self-start sm:self-center flex items-center gap-2.5 rounded-xl bg-christmas-cream border border-christmas-gold/55 px-3.5 py-2 shadow-sm">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-christmas-forest ring-2 ring-christmas-gold/50 animate-pulse" />
            <span className="text-xs sm:text-sm font-semibold text-christmas-ink">
              Buzón abierto • Ruta polar activa
            </span>
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* PANEL IZQUIERDO: Formulario sobre pliego antiguo */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-6 antique-card rounded-2xl border border-christmas-gold/55 p-5 sm:p-7"
          >
            <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-christmas-gold/35">
              <div>
                <h2
                  id="titulo-formulario"
                  className="font-serif text-xl sm:text-2xl font-bold text-christmas-ink"
                >
                  Escribe tu carta
                </h2>
                <p className="text-sm text-christmas-sepia mt-0.5">
                  Todos los campos son necesarios para el despacho aéreo.
                </p>
              </div>
              <span
                className="w-10 h-10 rounded-full bg-christmas-crimson text-christmas-goldLight border border-christmas-gold flex items-center justify-center text-lg shadow-sm select-none"
                role="img"
                aria-label="Sello de lacre"
              >
                ✉️
              </span>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="campo-nombre"
                    className="block text-sm font-semibold text-christmas-ink mb-1.5"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="campo-nombre"
                    name="nombre"
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="given-name"
                    placeholder="Ej. Lucía"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    disabled={enviando}
                    className="w-full rounded-xl border border-christmas-gold/55 bg-christmas-field px-3.5 py-2.5 text-base text-christmas-ink placeholder:text-christmas-muted/70 shadow-inner focus:border-christmas-crimson focus:outline-none focus:ring-2 focus:ring-christmas-crimson/25 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="campo-ciudad"
                    className="block text-sm font-semibold text-christmas-ink mb-1.5"
                  >
                    Tu ciudad
                  </label>
                  <input
                    id="campo-ciudad"
                    name="ciudad"
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="address-level2"
                    placeholder="Ej. Buenos Aires"
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                    disabled={enviando}
                    className="w-full rounded-xl border border-christmas-gold/55 bg-christmas-field px-3.5 py-2.5 text-base text-christmas-ink placeholder:text-christmas-muted/70 shadow-inner focus:border-christmas-crimson focus:outline-none focus:ring-2 focus:ring-christmas-crimson/25 disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="campo-carta"
                    className="block text-sm font-semibold text-christmas-ink"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      cercaDelLimite ? 'text-christmas-crimson' : 'text-christmas-muted'
                    }`}
                    aria-live="polite"
                  >
                    {carta.length} / {MAX_CARACTERES}
                  </span>
                </div>

                <textarea
                  id="campo-carta"
                  name="carta"
                  rows={5}
                  required
                  maxLength={MAX_CARACTERES}
                  placeholder="Querido Santa, este año quiero contarte que..."
                  value={carta}
                  onChange={(e) => setCarta(e.target.value.slice(0, MAX_CARACTERES))}
                  disabled={enviando}
                  className="w-full rounded-xl border border-christmas-gold/55 bg-christmas-field px-3.5 py-3 text-base leading-relaxed text-christmas-ink placeholder:text-christmas-muted/70 shadow-inner focus:border-christmas-crimson focus:outline-none focus:ring-2 focus:ring-christmas-crimson/25 disabled:opacity-60 resize-y"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div className="pt-1">
                <p className="text-xs font-bold uppercase tracking-wider text-christmas-pine mb-2">
                  ✦ Sugerencias rápidas (toca para agregar)
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia}
                      type="button"
                      disabled={enviando || carta.length >= MAX_CARACTERES}
                      onClick={() => agregarSugerencia(sugerencia)}
                      className="text-left text-xs sm:text-sm rounded-full border border-christmas-gold/60 bg-christmas-parchment/70 hover:bg-christmas-pine hover:text-christmas-goldLight hover:border-christmas-pine active:scale-[0.99] text-christmas-ink font-medium px-3.5 py-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-christmas-pine/35 disabled:opacity-45 disabled:pointer-events-none"
                    >
                      + {sugerencia}
                    </button>
                  ))}
                </div>
              </div>

              {/* Consentimiento explícito para publicar (desmarcado por defecto) */}
              <label className="flex items-start gap-2.5 rounded-xl border border-christmas-gold/45 bg-christmas-parchment/50 px-3.5 py-3 text-sm text-christmas-ink cursor-pointer">
                <input
                  type="checkbox"
                  name="publicar"
                  checked={publicar}
                  onChange={(e) => setPublicar(e.target.checked)}
                  disabled={enviando}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-christmas-crimson"
                />
                <span>
                  Quiero que la respuesta de Santa aparezca en <strong>Cartas recientes</strong>{' '}
                  (se mostrarán mi nombre de pila, mi ciudad y la postal; mi carta original no se guarda).
                  Si eres menor de edad, pide permiso a un adulto.
                </span>
              </label>

              {/* Mensaje de error si falla validación */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-christmas-crimson/45 bg-red-950/[0.07] px-4 py-3 text-sm font-semibold text-christmas-crimson"
                >
                  {error}
                </div>
              )}

              {/* Botón de envío en rojo oscuro con filete dorado */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-christmas-crimson hover:bg-christmas-berry active:bg-[#540D0D] border border-christmas-gold/75 text-christmas-field font-semibold text-base px-5 py-3 shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-christmas-crimson disabled:opacity-75 disabled:cursor-wait"
                >
                  {enviando ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-christmas-goldLight shrink-0"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-90"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                        />
                      </svg>
                      <span>Los elfos están entregando tu carta...</span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true">🛷</span>
                      <span>Enviar carta al Polo Norte</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* PANEL DERECHO: Buzón Postal Navideño */}
          <section
            ref={buzonRef}
            aria-label="Buzón postal navideño"
            className="lg:col-span-6 antique-card rounded-2xl border border-christmas-gold/60 overflow-hidden"
          >
            {/* Cabecera verde pino con acentos dorados */}
            <div className="bg-christmas-pine border-b-2 border-christmas-gold/70 px-4 sm:px-6 pt-4 pb-0 text-christmas-field">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2">
                  <span className="text-xl" aria-hidden="true">
                    📮
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl font-bold tracking-wide text-christmas-goldLight">
                    Buzón del Polo Norte
                  </h2>
                </div>
                <span className="text-xs font-semibold text-christmas-goldLight border border-christmas-gold/50 bg-black/20 px-2.5 py-1 rounded-full">
                  ✦ Oficina Central
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Secciones del buzón"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  role="tab"
                  type="button"
                  id="tab-postal"
                  aria-selected={pestana === 'postal'}
                  aria-controls="panel-postal"
                  onClick={() => setPestana('postal')}
                  className={`min-h-[44px] rounded-t-xl px-3 py-2.5 text-sm sm:text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-christmas-goldLight ${
                    pestana === 'postal'
                      ? 'bg-christmas-cream text-christmas-crimson border-t-2 border-x border-christmas-gold shadow-sm'
                      : 'bg-white/10 text-christmas-field/90 hover:bg-white/15'
                  }`}
                >
                  Postal de Santa
                </button>

                <button
                  role="tab"
                  type="button"
                  id="tab-recientes"
                  aria-selected={pestana === 'recientes'}
                  aria-controls="panel-recientes"
                  onClick={() => {
                    setPestana('recientes');
                    void cargarCartasRecientes();
                  }}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-t-xl px-3 py-2.5 text-sm sm:text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-christmas-goldLight ${
                    pestana === 'recientes'
                      ? 'bg-christmas-cream text-christmas-crimson border-t-2 border-x border-christmas-gold shadow-sm'
                      : 'bg-white/10 text-christmas-field/90 hover:bg-white/15'
                  }`}
                >
                  <span>Cartas recientes</span>
                  <span
                    className={`inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 rounded-full text-xs font-bold ${
                      pestana === 'recientes'
                        ? 'bg-christmas-crimson text-christmas-goldLight'
                        : 'bg-christmas-gold/25 text-christmas-goldLight border border-christmas-gold/40'
                    }`}
                  >
                    {cartasRecientes.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Contenido de las pestañas */}
            <div className="p-4 sm:p-6">
              {pestana === 'postal' ? (
                <div
                  id="panel-postal"
                  role="tabpanel"
                  aria-labelledby="tab-postal"
                >
                  {enviando ? (
                    <div className="airmail-frame rounded-2xl shadow-sm">
                      <div className="postal-paper rounded-xl border border-christmas-gold/40 p-8 sm:p-10 text-center min-h-[340px] flex flex-col items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-christmas-crimson text-christmas-goldLight border-2 border-christmas-gold flex items-center justify-center text-2xl mb-4 animate-bounce shadow-sm">
                          🦌
                        </div>
                        <p className="font-serif text-xl font-bold text-christmas-crimson">
                          Los elfos están entregando tu carta...
                        </p>
                        <p className="mt-2 text-sm sm:text-base text-christmas-sepia max-w-sm">
                          Estampando el lacre dorado del Polo Norte y preparando la postal de respuesta de Santa.
                        </p>
                      </div>
                    </div>
                  ) : postalActual ? (
                    <article
                      aria-label={`Postal de Santa para ${postalActual.nombre}`}
                      className="airmail-frame rounded-2xl shadow-sm"
                    >
                      <div className="postal-paper rounded-xl border border-christmas-gold/45 p-5 sm:p-7">
                        {/* Encabezado de la postal: matasellos + estampilla */}
                        <div className="flex items-start justify-between gap-4 border-b border-christmas-gold/45 pb-4 mb-5">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-christmas-pine">
                              ✦ Correo Aéreo • Respuesta Oficial
                            </p>
                            <p className="mt-1 font-serif text-lg sm:text-xl font-bold text-christmas-ink">
                              Para: {postalActual.nombre}
                            </p>
                            <p className="text-sm text-christmas-sepia">
                              Destino: <span className="font-semibold text-christmas-ink">{postalActual.ciudad}</span>
                            </p>
                            <p className="mt-1 text-xs font-medium text-christmas-muted">
                              Matasellos: {formatearFecha(postalActual.createdAt)}
                            </p>
                          </div>

                          <div className="shrink-0 flex flex-col items-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/north-pole-stamp.svg"
                              alt="Estampilla postal del Polo Norte"
                              className="w-16 sm:w-20 h-auto drop-shadow-sm rotate-2"
                            />
                          </div>
                        </div>

                        {/* Cuerpo de la carta de Santa */}
                        <div className="space-y-3.5 font-serif text-base sm:text-[17px] leading-relaxed text-christmas-ink whitespace-pre-line">
                          {postalActual.respuesta}
                        </div>

                        {/* Pie de la postal con cita breve del remitente */}
                        <div className="mt-6 pt-4 border-t border-christmas-gold/45 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-christmas-sepia">
                          <span className="font-bold text-christmas-crimson">
                            ★ Sello Auténtico del Taller de Santa Claus
                          </span>
                          {postalActual.cartaOriginal ? (
                            <span
                              className="italic truncate max-w-xs"
                              title={postalActual.cartaOriginal}
                            >
                              Tu carta: &ldquo;{postalActual.cartaOriginal}&rdquo;
                            </span>
                          ) : (
                            <span className="italic">
                              Postal enviada a {postalActual.ciudad}
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div className="airmail-frame rounded-2xl shadow-sm">
                      <div className="postal-paper rounded-xl border border-christmas-gold/45 p-6 sm:p-9 min-h-[340px] flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="inline-block text-xs font-bold uppercase tracking-widest text-christmas-pine bg-christmas-pine/10 border border-christmas-pine/25 px-2.5 py-1 rounded-md">
                              Vista previa postal
                            </span>
                            <h3 className="mt-3 font-serif text-xl sm:text-2xl font-bold text-christmas-ink">
                              Tu postal del Polo Norte aparecerá aquí
                            </h3>
                          </div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/north-pole-stamp.svg"
                            alt="Estampilla postal del Polo Norte"
                            className="w-14 sm:w-16 h-auto opacity-95 drop-shadow-sm"
                          />
                        </div>

                        <p className="my-6 text-sm sm:text-base text-christmas-sepia leading-relaxed">
                          Completa el formulario de la izquierda con tu nombre, tu ciudad y tus deseos navideños. En cuanto presiones{' '}
                          <strong className="text-christmas-crimson">
                            &ldquo;Enviar carta al Polo Norte&rdquo;
                          </strong>
                          , los elfos carteros traerán la respuesta personalizada de Santa en esta postal.
                        </p>

                        <div className="rounded-xl bg-christmas-parchment/85 border border-christmas-gold/50 px-4 py-3 text-xs sm:text-sm text-christmas-ink font-medium flex items-center gap-2.5">
                          <span className="text-christmas-goldDark" aria-hidden="true">
                            ✦
                          </span>
                          <span>
                            Consejo: puedes usar los chips de sugerencias rápidas para inspirarte.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  id="panel-recientes"
                  role="tabpanel"
                  aria-labelledby="tab-recientes"
                >
                  {cargandoHistorial ? (
                    <div className="py-14 text-center text-sm font-medium text-christmas-sepia">
                      Consultando el registro de correo de los elfos...
                    </div>
                  ) : errorHistorial && cartasRecientes.length === 0 ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-christmas-crimson/40 bg-red-950/[0.06] p-6 text-center text-sm font-medium text-christmas-crimson"
                    >
                      {errorHistorial}
                    </div>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-christmas-gold/65 bg-christmas-parchment/55 p-8 text-center min-h-[300px] flex flex-col items-center justify-center">
                      <span className="text-3xl mb-2" aria-hidden="true">
                        📬
                      </span>
                      <h3 className="font-serif text-lg font-bold text-christmas-ink">
                        Aún no hay cartas registradas
                      </h3>
                      <p className="mt-1 text-sm text-christmas-sepia max-w-sm">
                        ¡Sé la primera persona en inaugurar el buzón del Polo Norte enviando tu carta desde el panel izquierdo!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                      {cartasRecientes.map((item) => {
                        const esActiva = postalActual?.id === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`rounded-xl border p-4 transition-colors ${
                              esActiva
                                ? 'border-christmas-crimson/65 bg-christmas-parchment/80 shadow-sm'
                                : 'border-christmas-gold/45 bg-christmas-field'
                            }`}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <span className="font-serif font-bold text-base text-christmas-ink">
                                  {item.nombre}
                                </span>
                                <span className="text-sm text-christmas-sepia">
                                  {' '}
                                  • {item.ciudad}
                                </span>
                              </div>
                              <span className="text-xs font-medium text-christmas-muted">
                                {formatearFecha(item.createdAt)}
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-christmas-ink leading-relaxed line-clamp-3">
                              &ldquo;{item.respuesta}&rdquo;
                            </p>

                            <div className="mt-3 flex justify-end">
                              <button
                                type="button"
                                onClick={() => seleccionarCartaReciente(item)}
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-christmas-crimson hover:text-christmas-berry underline decoration-christmas-gold underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-christmas-crimson rounded px-1 py-0.5"
                              >
                                <span>Ver postal de Santa</span>
                                <span aria-hidden="true">→</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Pie de página */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 text-center text-xs sm:text-sm font-medium text-christmas-sepia">
        La Correspondencia de Santa • Correo Oficial del Polo Norte • Desplegable en Google Cloud Run
      </footer>
    </div>
  );
}

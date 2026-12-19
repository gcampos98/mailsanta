# Especificación Técnica — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web festiva e interactiva que permite a cualquier persona escribir una carta navideña desde su ciudad y recibir al instante una respuesta cálida de Santa Claus en formato de postal del Polo Norte, además de consultar las cartas enviadas recientemente en el buzón compartido.

El proyecto está diseñado como una base limpia, modular y lista para producción en **Google Cloud Run**, preparada para evolucionar fácilmente hacia generación de respuestas con Inteligencia Artificial y persistencia en base de datos.

---

## 2. Stack técnico

- **Framework:** Next.js 16.5 (App Router, empaquetado con `output: 'standalone'`)
- **Lenguaje:** TypeScript 5 (`strict: true`)
- **Interfaz y estilos:** React 19 + Tailwind CSS 3.4 + CSS personalizado para detalles postales
- **Backend:** Next.js Route Handlers (`POST /api/carta`, `GET /api/cartas`) sobre Node.js
- **IA y datos:** Gemini en Vertex AI (`@google/genai`) y Cloud Firestore, autenticados con ADC
- **Contenedor e infraestructura:** Docker multi-etapa (`node:22-alpine`, puerto `8080`, `0.0.0.0`, usuario sin privilegios) orientado a **Google Cloud Run**

---

## 3. Funcionalidades

### Formulario de envío (panel izquierdo)
- Tres campos obligatorios con validación en cliente y servidor:
  - **Tu nombre** (máx. 80 caracteres).
  - **Tu ciudad** (máx. 80 caracteres).
  - **Tu carta para Santa** (máx. 500 caracteres, con contador de caracteres en vivo `X / 500`).
- **Chips de sugerencias rápidas:** frases navideñas predefinidas que se insertan o concatenan con un toque/clic sin exceder el límite de 500 caracteres.
- **Estado de envío:** bloquea entradas duplicadas, muestra el mensaje animado *"Los elfos están entregando tu carta..."* y enfoca automáticamente el buzón postal en pantallas móviles.

### Postal de Santa (panel derecho — pestaña *"Postal de Santa"*)
- Presenta una vista previa de bienvenida antes del primer envío.
- Al enviar una carta (o al seleccionar una existente del historial), despliega la respuesta personalizada de Santa con estética de correo aéreo del Polo Norte: marco tricolor, estampilla oficial (`north-pole-stamp.svg`), matasellos con fecha/hora, destinatario, ciudad y cita del mensaje original.

### Cartas recientes (panel derecho — pestaña *"Cartas recientes"*)
- Consulta `GET /api/cartas` al cargar la página. Solo muestra cartas cuyos remitentes marcaron la casilla de consentimiento.
- Muestra el nombre de pila, la ciudad, la fecha y la postal de Santa (la carta original nunca se guarda).

---

## 4. Estructura de archivos

```text
mailsanta/
├── .dockerignore                  # Exclusiones para el contexto de compilación Docker
├── .gcloudignore                  # Exclusiones al subir código fuente a Google Cloud Build
├── .gitignore                     # Exclusiones estándar de Git para Next.js y archivos .env*
├── Dockerfile                     # Imagen multi-etapa de producción (0.0.0.0:8080)
├── SPEC.md                        # Especificación técnica del proyecto
├── next-env.d.ts                  # Declaraciones de tipos base de Next.js
├── next.config.mjs                # Configuración de Next.js (output: 'standalone')
├── package.json                   # Dependencias y scripts de desarrollo/compilación
├── postcss.config.mjs             # Configuración de PostCSS para Tailwind CSS
├── tailwind.config.ts             # Tema navideño (colores cálidos, tipografías y sombras)
├── tsconfig.json                  # Configuración estricta de TypeScript y alias @/*
├── public/
│   └── north-pole-stamp.svg       # Estampilla vectorial del Polo Norte
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── carta/
    │   │   │   └── route.ts       # POST /api/carta: validación, rate limit y Gemini
    │   │   └── cartas/
    │   │       └── route.ts       # GET /api/cartas: postales públicas (con consentimiento)
    │   ├── globals.css            # Estilos globales, marco aéreo y papel postal
    │   ├── layout.tsx             # Layout raíz en español y metadatos SEO
    │   └── page.tsx               # Interfaz principal responsiva en dos paneles
    └── lib/
        ├── config.ts              # Variables de entorno (proyecto, región)
        ├── firestore.ts           # Cliente de Firestore (ADC)
        ├── santa.ts               # Plantillas festivas (referencia)
        └── seguridad.ts           # Rate limiting, IP, body limitado, origen, saneamiento
```

---

## 5. Cómo correr en local

### Requisitos previos
- **Node.js 20.9** o superior y **npm**.
- Credenciales ADC (`gcloud auth application-default login`) y la variable `GOOGLE_CLOUD_PROJECT` con el ID del proyecto (por ejemplo en `.env.local`, que está excluido de git).

### Pasos

1. Instalar dependencias en la raíz del proyecto:
   ```bash
   npm install
   ```

2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   Abrir http://localhost:3000 en el navegador.

3. *(Opcional)* Probar la compilación de producción localmente en el puerto `8080`:
   ```bash
   npm run build
   npm run start
   ```
   *(O con Docker: `docker build -t mailsanta .` y `docker run -p 8080:8080 mailsanta`).*

---

## 6. Cómo desplegar en Cloud Run

### Requisitos previos
- Tener instalado **Google Cloud CLI (`gcloud`)** e iniciar sesión:
  ```bash
  gcloud auth login
  gcloud config set project TU_PROJECT_ID
  ```
- Habilitar las APIs necesarias (una sola vez por proyecto):
  ```bash
  gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
  ```

### Variables de entorno

| Variable | Obligatoria | Por defecto | Uso |
|---|---|---|---|
| `GOOGLE_CLOUD_PROJECT` | Sí | — | Proyecto de Vertex AI y Firestore |
| `GOOGLE_CLOUD_LOCATION` | No | `global` | Región de Vertex AI |
| `MODELO_GEMINI` | No | `gemini-3.8-flash` | Modelo a usar |
| `LIMITE_CARTAS_POR_IP` | No | `5` | Cartas por IP por ventana |
| `VENTANA_LIMITE_IP_SEGUNDOS` | No | `600` | Duración de la ventana por IP |
| `LIMITE_CARTAS_GLOBAL_POR_MINUTO` | No | `30` | Tope por instancia y minuto |
| `PROXIES_CONFIABLES` | No | `0` | Proxies extra delante de Cloud Run (p. ej. `1` con balanceador) |
| `ORIGENES_PERMITIDOS` | No | — | Orígenes adicionales permitidos (separados por coma) |

### Cuenta de servicio dedicada (una sola vez)

```bash
gcloud iam service-accounts create mailsanta-run --display-name="La Correspondencia de Santa"
gcloud projects add-iam-policy-binding TU_PROJECT_ID --member="serviceAccount:mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com" --role="roles/aiplatform.user"
gcloud projects add-iam-policy-binding TU_PROJECT_ID --member="serviceAccount:mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com" --role="roles/datastore.user"
```

### Despliegue directo desde el código fuente

Ejecutar desde la raíz del proyecto (`d:\GCP\mailsanta`):

```bash
gcloud run deploy la-correspondencia-de-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --service-account mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com \
  --max-instances 3 \
  --concurrency 40 \
  --set-env-vars GOOGLE_CLOUD_PROJECT=TU_PROJECT_ID
```

*(En Windows CMD/PowerShell en una sola línea):*
```powershell
gcloud run deploy la-correspondencia-de-santa --source . --region us-central1 --allow-unauthenticated --service-account mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com --max-instances 3 --concurrency 40 --set-env-vars GOOGLE_CLOUD_PROJECT=TU_PROJECT_ID
```

> Configura también una **alerta de presupuesto** en Cloud Billing para detectar abuso a tiempo.

Cloud Build usará automáticamente el `Dockerfile` multi-etapa y `.gcloudignore`, construirá la imagen `standalone` y publicará el servicio escuchando en `0.0.0.0:8080`.

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas desacopladas (`src/lib/santa.ts`):** por ahora Santa responde eligiendo entre 5 plantillas cálidas en español que inyectan nombre, ciudad y un extracto de la carta, mencionando a los elfos, a Rodolfo o al trineo. La función `generarRespuesta` se definió como `async` (`Promise<string>`) para que sustituirla más adelante por un modelo de IA no requiera cambiar la API ni el frontend.
- **Respuestas con Gemini en Vertex AI:** `src/app/api/carta/route.ts` genera la postal con `@google/genai`; las plantillas de `src/lib/santa.ts` quedan como referencia.
- **Persistencia en Cloud Firestore con consentimiento:** solo las cartas marcadas para publicar se guardan en la colección `cartasPublicas`.
- **Empaquetado `output: 'standalone'`:** reduce drásticamente el tamaño de la imagen Docker final y acelera los arranques en frío (*cold starts*) en Cloud Run.
- **`Dockerfile` reproducible:** la etapa `deps` exige `package-lock.json` y usa `npm ci`.
- **Tipografías nativas y activos vectoriales locales:** se utilizan pilas tipográficas del sistema (`serif` y `sans-serif`) y un SVG propio para evitar llamadas de red externas durante el `next build` y asegurar alto contraste y legibilidad en móviles (`font-size >= 16px` en campos de formulario para evitar zoom forzado en iOS).

---

## 8. Seguridad

- **API (`POST /api/carta`):** verificación de `Origin`, exige `Content-Type: application/json`, cuerpo máximo de 8 KB, límite de frecuencia en memoria (por IP y global por instancia, ver `src/lib/seguridad.ts`), saneamiento de caracteres de control y validación de longitudes.
- **Gemini:** filtros de seguridad `BLOCK_LOW_AND_ABOVE`, datos del usuario delimitados con etiquetas y tratados como datos (no instrucciones), detección de bloqueos (`finishReason`), timeout de 30 s y eliminación de URLs en la respuesta.
- **Privacidad:** solo se guarda en Firestore (`cartasPublicas`) si el usuario marca la casilla de consentimiento; se almacenan nombre de pila, ciudad y respuesta. La carta original no se guarda. La colección antigua `cartas` ya no se expone.
- **Cabeceras HTTP:** CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP y sin `X-Powered-By` (`next.config.mjs`).
- **Infraestructura:** contenedor sin root, `npm ci` reproducible, cuenta de servicio dedicada con privilegios mínimos y `--max-instances` para acotar costos.

## 9. Pendientes

- **Rate limiting distribuido:** el límite actual es por instancia; para un tope global usar Cloud Armor (con balanceador) o un contador compartido (Firestore/Memorystore).
- **Anti-bots:** integrar reCAPTCHA Enterprise o Firebase App Check en el formulario.
- **Moderación previa a publicar:** revisión manual o clasificador adicional antes de mostrar postales en *"Cartas recientes"*.
- **Limpieza de datos antiguos:** eliminar la colección heredada `cartas` y definir una política de retención (TTL de Firestore) para `cartasPublicas`.

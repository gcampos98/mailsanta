# La Correspondencia de Santa 🎅

Aplicación web full-stack donde cualquier persona puede escribir su carta navideña y recibir al instante una postal personalizada de Santa Claus generada con **Gemini (Vertex AI)**, además de explorar postales compartidas voluntariamente en **Cloud Firestore**.

Diseñada y endurecida para producción en **Google Cloud Run** con foco en seguridad, privacidad (minimización de datos) y control de costos.

> **Demo en vivo:** https://correspondencia-santa-687537791368.us-central1.run.app
> 
> **Capturas:** <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/c8dca8fb-ebbf-4059-93ee-365ab6d69afc" />

---

## Arquitectura

```mermaid
flowchart LR
  U["Usuario (Navegador)"] -->|HTTPS| CR["Cloud Run (Next.js 16 standalone)"]
  CR -->|"ADC + Safety Settings"| VA["Vertex AI (Gemini)"]
  CR -->|"Solo con consentimiento"| FS["Cloud Firestore (cartasPublicas)"]
```

- **Autenticación sin secretos:** utiliza *Application Default Credentials (ADC)*; no hay claves API ni archivos JSON en el repositorio.
- **Contenedor mínimo y seguro:** `Dockerfile` multi-etapa con `node:22-alpine`, `npm ci` reproducible y ejecución con usuario sin privilegios (`nextjs`).

---

## Stack técnico

- **Frontend y Backend:** Next.js 16.5 (App Router, `output: 'standalone'`), React 19, TypeScript 5 (`strict: true`)
- **Estilos:** Tailwind CSS 3.4 + CSS postal personalizado
- **IA:** Gemini en Vertex AI mediante `@google/genai`
- **Base de datos:** Cloud Firestore (`@google-cloud/firestore`)
- **Infraestructura:** Docker multi-etapa → Google Cloud Run

---

## Decisiones de seguridad y privacidad

| Área | Implementación |
|---|---|
| **Protección de API (`POST /api/carta`)** | Verificación de `Origin`, `Content-Type: application/json` obligatorio, cuerpo máximo de 8 KB (cortado en streaming), saneamiento de caracteres de control y validación estricta de longitudes. |
| **Control de abuso y costos** | Límite de frecuencia en memoria por IP (ventana deslizante) y tope global por instancia (`429 Too Many Requests` + `Retry-After`), configurable por variables de entorno y pensado para combinarse con `--max-instances` en Cloud Run. |
| **Seguridad en LLM (Gemini)** | Mitigación de *prompt injection* delimitando la entrada del usuario con etiquetas XML y tratándola como datos (no instrucciones); filtros `BLOCK_LOW_AND_ABOVE`; validación de `finishReason`; *timeout* de 30 s; y eliminación de URLs en la respuesta. |
| **Privacidad por diseño** | Casilla de consentimiento **desmarcada por defecto**. Solo si el usuario acepta se guarda en `cartasPublicas` el nombre de pila, la ciudad y la postal de Santa. **La carta original nunca se persiste** (minimización de datos pensando en menores y familias). |
| **Cabeceras HTTP** | CSP estricta, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP y `poweredByHeader: false`. |
| **Dependencias y build** | Next.js 16.5 / React 19 (`npm audit` sin vulnerabilidades), `npm ci` obligatorio en Docker y usuario no-root en runtime. |

---

## Estructura del proyecto

```text
├── Dockerfile
├── next.config.mjs                 # Salida standalone y cabeceras de seguridad
├── .env.example                    # Plantilla de variables de entorno
├── SPEC.md                         # Especificación técnica detallada
├── public/
│   └── north-pole-stamp.svg
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── carta/route.ts      # POST /api/carta (validación, rate limit, Gemini)
    │   │   └── cartas/route.ts     # GET /api/cartas (postales públicas con consentimiento)
    │   ├── globals.css
    │   ├── layout.tsx
    │   └── page.tsx                # Interfaz en dos paneles + consentimiento explícito
    └── lib/
        ├── config.ts               # Lectura de variables de entorno
        ├── firestore.ts            # Singleton de Firestore con ADC
        ├── seguridad.ts            # Rate limit, IP real, lectura acotada, Origin, saneamiento
        └── santa.ts                # Plantillas festivas de referencia
```

---

## Cómo correrlo en local

### Requisitos
- **Node.js 20.9+** y `npm`
- Un proyecto de **Google Cloud** con **Vertex AI** y **Cloud Firestore** habilitados
- Credenciales locales mediante ADC (`gcloud auth application-default login`)

### Pasos

```bash
git clone https://github.com/TU_USUARIO/mailsanta.git
cd mailsanta
npm ci
cp .env.example .env.local
# Edita .env.local y configura GOOGLE_CLOUD_PROJECT
npm run dev
```

Abre `http://localhost:3000`.

### Scripts útiles

```bash
npm run typecheck   # Verifica tipos con TypeScript
npm run build       # Compilación de producción
npm run start       # Inicia el servidor en el puerto 8080
npm run audit:prod  # Auditoría de dependencias de producción
```

---

## Variables de entorno

| Variable | Obligatoria | Por defecto | Descripción |
|---|---|---|---|
| `GOOGLE_CLOUD_PROJECT` | Sí | — | ID del proyecto de Google Cloud |
| `GOOGLE_CLOUD_LOCATION` | No | `global` | Región de Vertex AI |
| `MODELO_GEMINI` | No | `gemini-3.8-flash` | Modelo Gemini a utilizar |
| `LIMITE_CARTAS_POR_IP` | No | `5` | Máximo de cartas por IP por ventana |
| `VENTANA_LIMITE_IP_SEGUNDOS` | No | `600` | Duración de la ventana por IP (en segundos) |
| `LIMITE_CARTAS_GLOBAL_POR_MINUTO` | No | `30` | Tope de cartas por minuto y por instancia |
| `PROXIES_CONFIABLES` | No | `0` | Proxies confiables extra delante de Cloud Run |
| `ORIGENES_PERMITIDOS` | No | — | Orígenes extra permitidos separados por coma |

---

## Despliegue en Google Cloud Run

Crea una cuenta de servicio dedicada con **privilegios mínimos**:

```bash
gcloud iam service-accounts create mailsanta-run --display-name="La Correspondencia de Santa"
gcloud projects add-iam-policy-binding TU_PROJECT_ID \
  --member="serviceAccount:mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"
gcloud projects add-iam-policy-binding TU_PROJECT_ID \
  --member="serviceAccount:mailsanta-run@TU_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/datastore.user"
```

Despliega el servicio con tope de instancias:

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

> Recomendado: configurar una alerta de presupuesto en Cloud Billing.

---

## Próximas mejoras

- Rate limiting distribuido con Cloud Armor o Memorystore/Firestore.
- Protección anti-bots con reCAPTCHA Enterprise o Firebase App Check.
- Moderación previa a publicar y política de retención automática (TTL en Firestore).

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE).

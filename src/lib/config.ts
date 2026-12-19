/**
 * Configuración del entorno. El ID de proyecto ya no está escrito en el código:
 * se toma de `GOOGLE_CLOUD_PROJECT` (o `GCLOUD_PROJECT`).
 */
export function obtenerProyectoGcp({ requerido }: { requerido: boolean }): string | undefined {
  const proyecto = (process.env.GOOGLE_CLOUD_PROJECT ?? process.env.GCLOUD_PROJECT ?? '').trim();
  if (!proyecto && requerido) {
    throw new Error(
      'Falta la variable de entorno GOOGLE_CLOUD_PROJECT con el ID del proyecto de Google Cloud.'
    );
  }
  return proyecto || undefined;
}

export function obtenerRegionVertex(): string {
  return (process.env.GOOGLE_CLOUD_LOCATION ?? '').trim() || 'global';
}

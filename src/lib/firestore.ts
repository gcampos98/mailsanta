import { Firestore } from '@google-cloud/firestore';
import { obtenerProyectoGcp } from '@/lib/config';

/**
 * Colección con las cartas cuyos remitentes dieron consentimiento explícito
 * para aparecer en "Cartas recientes". Solo guarda los datos mínimos que se
 * muestran: nombre de pila, ciudad, respuesta de Santa y fecha.
 *
 * (La colección anterior `cartas`, que guardaba todo sin consentimiento,
 * ya no se lee ni se escribe.)
 */
export const COLECCION_CARTAS_PUBLICAS = 'cartasPublicas';

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as unknown as {
  __firestoreSanta?: Firestore;
};

/**
 * Devuelve una instancia única de Cloud Firestore autenticada mediante ADC
 * (Application Default Credentials), sin claves API ni archivos JSON locales.
 */
export function obtenerFirestore(): Firestore {
  if (!globalForFirestore.__firestoreSanta) {
    const projectId = obtenerProyectoGcp({ requerido: false });
    globalForFirestore.__firestoreSanta = new Firestore(projectId ? { projectId } : {});
  }
  return globalForFirestore.__firestoreSanta;
}

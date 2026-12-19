import { Timestamp } from '@google-cloud/firestore';
import { NextResponse } from 'next/server';
import {
  COLECCION_CARTAS_PUBLICAS,
  type CartaReciente,
  obtenerFirestore,
} from '@/lib/firestore';
import { nombreDePila } from '@/lib/seguridad';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const LIMITE_CARTAS_RECIENTES = 20;

function serializarCreatedAt(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === 'string' && valor.trim()) {
    return valor;
  }
  return new Date().toISOString();
}

export async function GET() {
  try {
    const snapshot = await obtenerFirestore()
      .collection(COLECCION_CARTAS_PUBLICAS)
      .orderBy('createdAt', 'desc')
      .limit(LIMITE_CARTAS_RECIENTES)
      .get();

    // Solo se exponen campos públicos (lista blanca), nunca el documento completo
    const cartas: CartaReciente[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        nombre: typeof data.nombre === 'string' ? nombreDePila(data.nombre) : 'Anónimo',
        ciudad: typeof data.ciudad === 'string' ? data.ciudad : 'Polo Norte',
        respuesta: typeof data.respuesta === 'string' ? data.respuesta : '',
        createdAt: serializarCreatedAt(data.createdAt),
      };
    });

    return NextResponse.json(
      { cartas },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Error al consultar cartas recientes en Cloud Firestore:', error);
    return NextResponse.json(
      { error: 'No se pudieron consultar las cartas recientes en este momento.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

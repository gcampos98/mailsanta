export interface EntradaCarta {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaGuardada extends EntradaCarta {
  id: string;
  respuesta: string;
  fecha: string;
}

type PlantillaSanta = (datos: EntradaCarta, extracto: string) => string;

const PLANTILLAS_RESPUESTA: PlantillaSanta[] = [
  ({ nombre, ciudad }, extracto) =>
    `¡Jo, jo, jo! Querido/a ${nombre}:\n\n` +
    `¡Qué alegría tan grande recibir tu mensaje desde ${ciudad}! Apenas llegó al buzón del Polo Norte, los elfos dejaron sus herramientas por un momento para leerlo conmigo junto a la chimenea.\n\n` +
    `Muchas gracias por escribirme con tanto cariño (${extracto}). Rodolfo ya hizo brillar su nariz roja de emoción y estamos afinando el trineo para nuestra ruta hacia ${ciudad} en Nochebuena.\n\n` +
    `Sigue compartiendo alegría con quienes te rodean.\n\n` +
    `Con todo mi afecto navideño,\nSanta Claus`,

  ({ nombre, ciudad }, extracto) =>
    `Querido/a ${nombre}:\n\n` +
    `Tu carta viajó cruzando nubes de nieve hasta llegar a mi escritorio aquí en el Polo Norte. ¡Siempre me entusiasma recibir noticias desde ${ciudad}!\n\n` +
    `Te agradezco de corazón cada palabra que me enviaste (${extracto}). Los elfos del taller ya tomaron nota especial en el Gran Libro Dorado mientras preparan el trineo para el gran viaje.\n\n` +
    `Que tu hogar en ${ciudad} se llene de luz, paz y chocolate caliente.\n\n` +
    `Un abrazo gigante desde la nieve,\nSanta Claus`,

  ({ nombre, ciudad }, extracto) =>
    `¡Hola, ${nombre}! ¡Jo, jo, jo!\n\n` +
    `Hace unos minutos Rodolfo se acercó dando saltitos porque vio llegar un sobre muy especial con matasellos de ${ciudad}. ¡Qué ilusión nos hizo abrir tu carta!\n\n` +
    `Gracias por tomarte el tiempo de escribirme y contarme tus deseos (${extracto}). Los elfos me pidieron que te mande muchos saludos mientras terminan de lustrar los cascabeles del trineo.\n\n` +
    `Mantén vivo ese hermoso espíritu navideño hasta nuestro paso por ${ciudad}.\n\n` +
    `Con cariño desde el Polo Norte,\nSanta Claus`,

  ({ nombre, ciudad }, extracto) =>
    `Muy querido/a ${nombre}:\n\n` +
    `¡Qué hermosa sorpresa llegó hoy desde ${ciudad}! La señora Claus, los elfos y yo leímos tu carta con una enorme sonrisa mientras caían copos de nieve afuera del taller.\n\n` +
    `Muchísimas gracias por tus palabras tan sinceras (${extracto}). Ya revisamos el mapa estelar hacia ${ciudad} y Rodolfo encabeza la fila junto al trineo, listo para despegar.\n\n` +
    `Te deseo unos días llenos de magia, unión y alegría.\n\n` +
    `Tu amigo del Polo Norte,\nSanta Claus`,

  ({ nombre, ciudad }, extracto) =>
    `¡Jo, jo, jo! Estimado/a ${nombre}:\n\n` +
    `Los elfos carteros acaban de entregarme tu sobre proveniente de ${ciudad} con un sello dorado de prioridad navideña. ¡Gracias de todo corazón por escribirme esta temporada!\n\n` +
    `Me encantó leer tu mensaje (${extracto}). El trineo ya está casi cargado y Rodolfo practica sus vuelos nocturnos para que lleguemos puntuales a los tejados de ${ciudad}.\n\n` +
    `Recibe un saludo muy cálido de todo el taller.\n\n` +
    `Con magia y gratitud,\nSanta Claus`,
];

function crearExtractoAmigable(carta: string): string {
  const limpio = carta.replace(/\s+/g, ' ').trim();
  const fragmento = limpio.length > 70 ? `${limpio.slice(0, 67).trimEnd()}...` : limpio;
  return `"${fragmento}"`;
}

/**
 * Genera la respuesta postal de Santa Claus en español.
 *
 * Punto de extensión para IA:
 * Esta función es `async` deliberadamente para que más adelante pueda reemplazarse
 * su cuerpo por una llamada a Vertex AI / Gemini API sin modificar la ruta `/api/carta`.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: EntradaCarta): Promise<string> {
  const indiceAleatorio = Math.floor(Math.random() * PLANTILLAS_RESPUESTA.length);
  const plantilla = PLANTILLAS_RESPUESTA[indiceAleatorio];
  const extracto = crearExtractoAmigable(carta);

  return plantilla({ nombre, ciudad, carta }, extracto);
}

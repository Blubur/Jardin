export type Campo = {
  grupo: string;
  clave: string;
  etiqueta: string;
  tipo: "texto" | "largo" | "imagen";
  porDefecto: string;
};

export const CAMPOS: Campo[] = [
  // Portada
  { grupo: "Home: portada", clave: "home.kicker", etiqueta: "Texto pequeño superior", tipo: "texto", porDefecto: "El Jardín de las Herederas" },
  { grupo: "Home: portada", clave: "home.titulo", etiqueta: "Título principal", tipo: "texto", porDefecto: "El Fuego de las Herederas" },
  { grupo: "Home: portada", clave: "home.intro", etiqueta: "Texto de presentación (deja una línea en blanco entre párrafos)", tipo: "largo", porDefecto: "En este mundo, nadie construye un trono, se lo tiene que ganar.\n\nCada nueva Estación, la alta sociedad feérica busca un nuevo hogar y se traslada a la casa de aquella familia que logre demostrarle a la Reina y a toda su Corte que puede acogerlos con calidez bajo su propio techo, abriéndole las puertas a los más hermosos privilegios.\n\nAquí, cada tierna pincelada guarda un secreto que espera ser descubierto. Y cada uno de esos secretos, tarde o temprano, encuentra la forma de acariciar la piel y quedarse muy cerca de ti." },
  { grupo: "Home: portada", clave: "home.imagen", etiqueta: "Imagen de portada (opcional)", tipo: "imagen", porDefecto: "" },

  // Qué hay dentro del sobre
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.titulo", etiqueta: "Título", tipo: "texto", porDefecto: "Qué hay dentro del sobre" },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.intro", etiqueta: "Introducción", tipo: "largo", porDefecto: "La papelería no es decoración: son los papeles de la Corte. Lees la historia y, además, tienes las pistas en la mano." },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.imagen", etiqueta: "Foto del sobre abierto (opcional)", tipo: "imagen", porDefecto: "" },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.1.titulo", etiqueta: "Pieza 1: título", tipo: "texto", porDefecto: "Un capítulo nuevo" },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.1.texto", etiqueta: "Pieza 1: texto", tipo: "largo", porDefecto: "El Fuego de las Herederas, impreso y listo para leer despacio, con algo caliente al lado." },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.2.titulo", etiqueta: "Pieza 2: título", tipo: "texto", porDefecto: "Una carta mía" },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.2.texto", etiqueta: "Pieza 2: texto", tipo: "largo", porDefecto: "Te cuento cómo nació la entrega y te dejo una pregunta para darle vueltas hasta el mes siguiente." },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.3.titulo", etiqueta: "Pieza 3: título", tipo: "texto", porDefecto: "Una nota de Irula, escrita a mano" },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.3.texto", etiqueta: "Pieza 3: texto", tipo: "largo", porDefecto: "La archivista de la Corte cataloga objetos, apunta costumbres y suelta algún cotilleo. Fíjate bien: a veces deja pistas." },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.4.titulo", etiqueta: "Pieza 4: título", tipo: "texto", porDefecto: "Documentos de la Corte" },
  { grupo: "Home: qué hay dentro del sobre", clave: "incluye.4.texto", etiqueta: "Pieza 4: texto", tipo: "largo", porDefecto: "Invitaciones, protocolos, árboles familiares, fichas ilustradas, recortables... Objetos del mundo, diseñados y dibujados a mano, que puedes tocar." },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.entregas.titulo", etiqueta: "Título de la lista de entregas", tipo: "texto", porDefecto: "Así son las primeras entregas" },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.entrega1", etiqueta: "Entrega 1", tipo: "largo", porDefecto: "Entrega 1 · La Ofrenda: una guía ilustrada de la Corte, sus flores y sus Casas." },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.entrega2", etiqueta: "Entrega 2", tipo: "largo", porDefecto: "Entrega 2 · El Nombre: las tarjetas de Protocolo de la Corte y un árbol familiar ilustrado." },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.entrega3", etiqueta: "Entrega 3", tipo: "largo", porDefecto: "Entrega 3 · Doce pasos: una casita recortable, un sticker y una ficha en blanco para crear tu propio personaje de la Casa Florín." },
  { grupo: "Home: qué hay dentro del sobre", clave: "sobre.nota", etiqueta: "Nota final", tipo: "largo", porDefecto: "Te suscribas cuando te suscribas, empiezas por la entrega 1." },

  // Cómo funciona
  { grupo: "Home: cómo funciona", clave: "como.titulo", etiqueta: "Título", tipo: "texto", porDefecto: "Cada mes, un nuevo capítulo" },
  { grupo: "Home: cómo funciona", clave: "como.intro", etiqueta: "Introducción", tipo: "largo", porDefecto: "Se trata de una entrega mensual que contiene un nuevo capítulo de la historia y papelería temática para que la lectura sea más inmersiva." },
  { grupo: "Home: cómo funciona", clave: "como.paso1.titulo", etiqueta: "Paso 1: título", tipo: "texto", porDefecto: "Te suscribes" },
  { grupo: "Home: cómo funciona", clave: "como.paso1.texto", etiqueta: "Paso 1: texto", tipo: "largo", porDefecto: "Eliges tu plan y entras en la Corte. Tu suscripción se gestiona de forma segura a través de Stripe." },
  { grupo: "Home: cómo funciona", clave: "como.paso2.titulo", etiqueta: "Paso 2: título", tipo: "texto", porDefecto: "Recibes tu entrega" },
  { grupo: "Home: cómo funciona", clave: "como.paso2.texto", etiqueta: "Paso 2: texto", tipo: "largo", porDefecto: "Tu primer sobre es siempre la entrega 1, llegues cuando llegues. Desde ahí, cada mes recibes el siguiente capítulo de El Fuego de las Herederas con los papeles de la Corte que lo acompañan." },
  { grupo: "Home: cómo funciona", clave: "como.paso3.titulo", etiqueta: "Paso 3: título", tipo: "texto", porDefecto: "Gestionas tu suscripción" },
  { grupo: "Home: cómo funciona", clave: "como.paso3.texto", etiqueta: "Paso 3: texto", tipo: "largo", porDefecto: "Stripe te envía tus facturas y, desde su portal seguro, puedes cambiar la tarjeta o cancelar cuando quieras." },

  // Planes
  { grupo: "Home: planes", clave: "planes.titulo", etiqueta: "Título", tipo: "texto", porDefecto: "Elige cómo leer" },
  { grupo: "Home: planes", clave: "planes.intro", etiqueta: "Introducción", tipo: "largo", porDefecto: "Suscríbete y empieza por la entrega 1, aunque llegues tarde: cada mes recibes la siguiente. Si pagas 3 meses de golpe, te sale más barato." },

  { grupo: "Home: plan suscripción", clave: "sub.nombre", etiqueta: "Nombre", tipo: "texto", porDefecto: "Suscripción mensual" },
  { grupo: "Home: plan suscripción", clave: "sub.precio", etiqueta: "Precio", tipo: "texto", porDefecto: "18,50 €" },
  { grupo: "Home: plan suscripción", clave: "sub.periodo", etiqueta: "Periodo (junto al precio)", tipo: "texto", porDefecto: "/ mes" },
  { grupo: "Home: plan suscripción", clave: "sub.nota", etiqueta: "Nota bajo el precio (preventa, avisos)", tipo: "largo", porDefecto: "Empiezas por la entrega 1, llegues cuando llegues." },
  { grupo: "Home: plan suscripción", clave: "sub.descripcion", etiqueta: "Descripción", tipo: "largo", porDefecto: "Cada mes, un capítulo nuevo de El Fuego de las Herederas con su papelería temática para hacer una lectura más inmersiva." },
  { grupo: "Home: plan suscripción", clave: "sub.boton", etiqueta: "Texto del botón", tipo: "texto", porDefecto: "Suscribirme" },

  { grupo: "Home: plan suscripción internacional", clave: "sub2.nombre", etiqueta: "Nombre", tipo: "texto", porDefecto: "Suscripción mensual internacional" },
  { grupo: "Home: plan suscripción internacional", clave: "sub2.precio", etiqueta: "Precio", tipo: "texto", porDefecto: "21,00 €" },
  { grupo: "Home: plan suscripción internacional", clave: "sub2.periodo", etiqueta: "Periodo (junto al precio)", tipo: "texto", porDefecto: "/ mes" },
  { grupo: "Home: plan suscripción internacional", clave: "sub2.nota", etiqueta: "Nota bajo el precio", tipo: "largo", porDefecto: "Para direcciones fuera de España." },
  { grupo: "Home: plan suscripción internacional", clave: "sub2.descripcion", etiqueta: "Descripción", tipo: "largo", porDefecto: "Lo mismo que la suscripción mensual, enviado a cualquier país al que llegue Correos: un capítulo nuevo cada mes con su papelería temática." },
  { grupo: "Home: plan suscripción internacional", clave: "sub2.boton", etiqueta: "Texto del botón", tipo: "texto", porDefecto: "Suscribirme (internacional)" },

  { grupo: "Home: 3 meses", clave: "tres.nombre", etiqueta: "Nombre", tipo: "texto", porDefecto: "3 meses de golpe" },
  { grupo: "Home: 3 meses", clave: "tres.nota", etiqueta: "Nota bajo el precio", tipo: "largo", porDefecto: "Sale a 17 € al mes. Para ti o para regalar." },
  { grupo: "Home: 3 meses", clave: "tres.descripcion", etiqueta: "Descripción", tipo: "largo", porDefecto: "Tres sobres, uno al mes, en un solo pago y sin renovación automática. Empiezan por la entrega 1. Si es un regalo, pon al pagar la dirección de la persona que lo recibe." },
  { grupo: "Home: 3 meses", clave: "tres.boton", etiqueta: "Texto del botón", tipo: "texto", porDefecto: "Pagar 3 meses" },

  { grupo: "Home: capítulo individual", clave: "cap.nombre", etiqueta: "Nombre", tipo: "texto", porDefecto: "capítulo individual" },
  { grupo: "Home: capítulo individual", clave: "cap.precio", etiqueta: "Precio", tipo: "texto", porDefecto: "21,50 €" },
  { grupo: "Home: capítulo individual", clave: "cap.nota", etiqueta: "Nota bajo el precio", tipo: "largo", porDefecto: "Pago único, sin suscripción. Bizum sólo está operativo en esta opción." },
  { grupo: "Home: capítulo individual", clave: "cap.descripcion", etiqueta: "Descripción", tipo: "largo", porDefecto: "Un sobre con su capítulo y su papelería, sin compromiso de continuidad. Para probar, o si prefieres pagar con Bizum.\nSi quieres seguir la historia, la suscripción te sale más barata y empieza por la entrega 1." },
  { grupo: "Home: capítulo individual", clave: "cap.boton", etiqueta: "Texto del botón", tipo: "texto", porDefecto: "Comprar Capítulo Individual." },
];

export function defecto(clave: string): string {
  return CAMPOS.find((c) => c.clave === clave)?.porDefecto ?? "";
}

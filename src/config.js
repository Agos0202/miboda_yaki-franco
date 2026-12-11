// Todos los datos editables de la invitación están en este archivo.
const config = {
  novios: "Yaqueline & Franco",
  fechaISO: "2027-04-17T21:00:00-03:00", // hora de Argentina
  fechaCorta: "17/04/2027",
  fechaLarga: "17 de Abril de 2027",

  ceremonia: {
    hora: "21:00hs",
    lugar: "Iglesia San Francisco Solano",
    direccion: "Banda del Río Salí, Tucumán",
    mapa: "https://maps.app.goo.gl/gXMwm4sxVjW5PzNf9?g_st=ic",
  },
  recepcion: {
    hora: "22:00hs",
    lugar: "Salón Queen",
    direccion: "Ruta Nacional 9 km 1286, Los Vallistos, Tucumán",
    mapa: "https://maps.app.goo.gl/cghpUSqmh5tNVsVB6?g_st=ic",
  },

  frase:
    "La semilla del amor que Dios puso en nuestros corazones ha crecido y llegó el gran momento de unir nuestras vidas para siempre. Te invitamos a acompañarnos en nuestro día especial.",
  cancion: "/Abel Pintos - El Amor en Mi Vida.mp3", // archivo dentro de public/
  inicioCancion: 10, // segundo en el que empieza a sonar
  dressCode: "Elegante",
  valorTarjeta: "$60.000",
  textoTarjeta:
    "Tu presencia es nuestro mejor regalo. Solo te pedimos que abones tu tarjeta.",

  menus: ["Clásico", "Vegetariano", "Vegano", "Infantil"],
  restricciones: ["Celiaquía (sin TACC)", "Intolerancia a la lactosa", "Diabetes"],
  maxPersonas: 10, // por confirmación (el mismo límite está en supabase/schema.sql)

  // Fotos del carrusel "Nuestra historia". Vacío = la sección no se muestra.
  // Copiar las fotos en public/fotos/ y listarlas: ["/fotos/1.jpg", "/fotos/2.jpg"]
  fotos: [],

  // Datos bancarios para pagar la tarjeta (botón en "Regalo").
  // null = el botón se ve, pero avisa que los datos llegan pronto.
  // Ejemplo: { titular: "...", cbu: "...", alias: "..." }
  banco: {
    titular: "Franco Emmanuel Fleury",
    cbu: "0000003100028882247683",
    alias: "boda.yf2027",
  },

  // Conexión con Supabase (pasos en supabase/schema.sql). Vacíos: en la
  // computadora funciona en modo prueba y en la web publicada el formulario
  // aparece como "todavía no disponible".
  // La clave pública puede estar acá; la "secret" / "service_role" NUNCA.
  supabaseUrl: "https://hblxyiycmtugyknjdkzc.supabase.co",
  supabaseKey: "sb_publishable_zqL9DwgGsbLAgDjWOOpnQA_bANbNnRE",
};

export default config;

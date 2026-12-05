import config from "./config";

const conectado = Boolean(config.supabaseUrl && config.supabaseKey);

// Sin Supabase conectado, al desarrollar se guarda solo en este navegador.
export const modoPrueba = !conectado && process.env.NODE_ENV !== "production";
export const disponible = conectado || modoPrueba;

// UUID v4. crypto.randomUUID no existe al abrir la página por http en la red local.
export const nuevoId = () => {
  const b = window.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return Array.from(b, (x) => x.toString(16).padStart(2, "0"))
    .join("")
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
};

export const leerLocal = (clave, porDefecto) => {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? porDefecto;
  } catch {
    return porDefecto;
  }
};

export const guardarLocal = (clave, valor) => {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Navegación privada: se sigue sin recordar los datos.
  }
};

// ---------- Modo prueba: misma lógica que supabase/schema.sql ----------

const leerPrueba = () =>
  leerLocal("boda-prueba", {
    personas: [],
    mesas: { cantidad: 10, capacidad: 10 },
  });
const guardarPrueba = (db) => guardarLocal("boda-prueba", db);

// Quien no asiste no ocupa mesa ni lleva menú.
const preparar = (p, anterior) =>
  p.asiste
    ? { ...p, mesa: anterior?.mesa || 0 }
    : { ...p, mesa: 0, menor3: false, menu: "", restricciones: [], alergias: "", canciones: "" };

// ---------- Supabase ----------

// Llama a una función de supabase/schema.sql.
async function pedir(funcion, parametros) {
  let r;
  let datos;
  try {
    r = await fetch(`${config.supabaseUrl}/rest/v1/rpc/${funcion}`, {
      method: "POST",
      headers: { apikey: config.supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify(parametros),
    });
    const texto = await r.text();
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    throw new Error("No se pudo conectar. Revisá tu internet y probá de nuevo.");
  }
  if (r.ok) return datos;
  // P0001: mensajes escritos por nosotros en schema.sql.
  if (datos?.code === "P0001") throw new Error(datos.message);
  console.error(datos);
  throw new Error("No se pudo guardar o leer la información. Probá de nuevo.");
}

// Lo que ve cada invitado: enviar o modificar su respuesta.
export async function confirmar({ grupo, asiste, personas, canciones, mensaje }) {
  if (modoPrueba) {
    const db = leerPrueba();
    const nuevas = personas.map((p, i) =>
      preparar(
        {
          ...p,
          grupo,
          asiste,
          canciones: i === 0 ? canciones.trim() : "",
          mensaje: i === 0 ? mensaje.trim() : "",
        },
        db.personas.find((x) => x.id === p.id)
      )
    );
    db.personas = [...db.personas.filter((p) => p.grupo !== grupo), ...nuevas];
    guardarPrueba(db);
    return;
  }
  await pedir("confirmar", {
    p_grupo: grupo,
    p_asiste: asiste,
    p_personas: personas,
    p_canciones: canciones,
    p_mensaje: mensaje,
  });
}

// ---------- Administrador ----------

const SESION = "admin-sesion";

const pedirAdmin = (funcion, parametros) =>
  pedir(funcion, { p_token: leerLocal(SESION, null), ...parametros });

export const haySesion = () => conectado && Boolean(leerLocal(SESION, null));

export async function entrar(usuario, clave) {
  if (modoPrueba) return;
  const r = await pedir("admin_entrar", { p_usuario: usuario, p_clave: clave });
  if (r.error) throw new Error(r.error);
  guardarLocal(SESION, r.token);
}

export async function salir() {
  try {
    await pedirAdmin("admin_salir");
  } finally {
    guardarLocal(SESION, null);
  }
}

export async function listar() {
  if (modoPrueba) return leerPrueba();
  const { personas, mesas } = await pedirAdmin("admin_listar");
  return { personas: personas.map((p) => ({ ...p, mesa: p.mesa || 0 })), mesas };
}

// No toca la mesa: esa se guarda con guardarMesas.
export async function guardarPersona(p) {
  if (modoPrueba) {
    const db = leerPrueba();
    const i = db.personas.findIndex((x) => x.id === p.id);
    const persona = preparar(p, db.personas[i]);
    if (i >= 0) db.personas[i] = persona;
    else db.personas.push(persona);
    guardarPrueba(db);
    return;
  }
  await pedirAdmin("admin_guardar_persona", { p_persona: p });
}

export async function borrarPersona(id) {
  if (modoPrueba) {
    const db = leerPrueba();
    db.personas = db.personas.filter((p) => p.id !== id);
    guardarPrueba(db);
    return;
  }
  await pedirAdmin("admin_borrar_persona", { p_id: id });
}

export async function guardarMesas(mesas, asignaciones) {
  if (modoPrueba) {
    const db = leerPrueba();
    db.mesas = mesas;
    db.personas = db.personas.map((p) => ({
      ...p,
      mesa: p.asiste ? asignaciones[p.id] ?? p.mesa : 0,
    }));
    guardarPrueba(db);
    return;
  }
  await pedirAdmin("admin_guardar_mesas", {
    p_cantidad: mesas.cantidad,
    p_capacidad: mesas.capacidad,
    p_asignaciones: asignaciones,
  });
}

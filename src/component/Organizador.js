import React, { useEffect, useState } from "react";
import config from "../config";
import {
  borrarPersona,
  disponible,
  entrar,
  guardarMesas,
  guardarPersona,
  haySesion,
  listar,
  modoPrueba,
  nuevoId,
  salir,
} from "../api";
import { asignarAlAzar } from "../mesas";
import CamposMenu, { personaVacia } from "./CamposMenu";
import "../style/formularios.css";
import "../style/organizador.css";

const detalle = (p) =>
  [p.menor3 && "Menor de 3 años", p.menu, ...p.restricciones, p.alergias]
    .filter(Boolean)
    .join(" · ");

const comidaEspecial = (p) =>
  p.asiste &&
  (p.restricciones.length > 0 ||
    Boolean(p.alergias) ||
    ["Vegetariano", "Vegano"].includes(p.menu));

const FILTROS = {
  Todos: () => true,
  Confirmados: (p) => p.asiste,
  "No asisten": (p) => !p.asiste,
  "Comida especial": comidaEspecial,
  "Menores de 3 años": (p) => p.asiste && Boolean(p.menor3),
};

// Panel privado de los novios: invitados, mesas, canciones y mensajes.
function Organizador() {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [datos, setDatos] = useState(null); // { personas, mesas }
  const [vista, setVista] = useState("invitados");
  const [filtro, setFiltro] = useState("Todos");
  const [editando, setEditando] = useState(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sinGuardar) return undefined;
    const avisar = (e) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sinGuardar]);

  // Si la sesión sigue abierta, se entra directo.
  useEffect(() => {
    if (!haySesion()) return;
    listar()
      .then(setDatos)
      .catch((err) => setError(err.message));
  }, []);

  // Ejecuta una operación mostrando el error si falla. Devuelve si salió bien.
  const ejecutar = async (operacion) => {
    setOcupado(true);
    setError("");
    try {
      await operacion();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const descartarCambios = () =>
    !sinGuardar ||
    window.confirm("Hay cambios de mesas sin guardar. ¿Descartarlos?");

  const ingresar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await entrar(usuario.trim(), clave);
      setDatos(await listar());
      setClave("");
    });
  };

  const actualizar = () =>
    descartarCambios() &&
    ejecutar(async () => {
      setDatos(await listar());
      setSinGuardar(false);
    });

  const cerrarSesion = () =>
    descartarCambios() &&
    ejecutar(async () => {
      // Aunque falle la conexión, se sale en este dispositivo.
      await salir().catch(() => {});
      setDatos(null);
      setSinGuardar(false);
    });

  const mensajeError = error && (
    <p className="aviso-error" role="alert">{error}</p>
  );

  if (!datos) {
    return (
      <main className="organizador formulario ingreso">
        <h1>{config.novios}</h1>
        <h2>Administrador</h2>
        {!disponible ? (
          <p>Falta conectar Supabase (ver supabase/schema.sql).</p>
        ) : (
          <form onSubmit={ingresar}>
            {modoPrueba ? (
              <p className="aviso-prueba">Modo prueba: no hace falta contraseña.</p>
            ) : (
              <>
                <label className="campo">
                  <span>Usuario</span>
                  <input
                    type="text"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="form-control"
                    required
                    autoComplete="username"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                  />
                </label>
                <label className="campo">
                  <span>Contraseña</span>
                  <input
                    type="password"
                    className="form-control"
                    required
                    autoComplete="current-password"
                    value={clave}
                    onChange={(e) => setClave(e.target.value)}
                  />
                </label>
              </>
            )}
            {mensajeError}
            <button className="btn-oliva" disabled={ocupado}>
              {ocupado ? "Entrando…" : "Entrar"}
            </button>
          </form>
        )}
        <p className="mt-4">
          <a href="#inicio" className="btn-texto">Volver a la invitación</a>
        </p>
      </main>
    );
  }

  const { personas, mesas } = datos;
  const asisten = personas.filter((p) => p.asiste);
  const enMesa = (n) => asisten.filter((p) => p.mesa === n);
  const sinMesa = enMesa(0);
  const lugares = mesas.cantidad * mesas.capacidad;
  const numeros = Array.from({ length: mesas.cantidad }, (_, i) => i + 1);
  const conteo = {};
  asisten.forEach((p) =>
    [p.menu, ...p.restricciones].filter(Boolean).forEach((x) => {
      conteo[x] = (conteo[x] || 0) + 1;
    })
  );

  const cambiarMesas = (cambios) => {
    setError("");
    setDatos((d) => ({ ...d, ...cambios }));
    setSinGuardar(true);
  };

  const mover = (id, mesa) => {
    const persona = personas.find((p) => p.id === id);
    if (!persona || persona.mesa === mesa) return;
    if (mesa && enMesa(mesa).length >= mesas.capacidad) {
      setError(`La mesa ${mesa} está completa.`);
      return;
    }
    cambiarMesas({
      personas: personas.map((p) => (p.id === id ? { ...p, mesa } : p)),
    });
  };

  const configurar = (campo, valor) => {
    const numero = Math.floor(Number(valor));
    if (!(numero >= 1 && numero <= 100) || numero === mesas[campo]) return;
    const nuevas = { ...mesas, [campo]: numero };
    // Quien queda fuera de lugar vuelve a "Sin mesa".
    const ocupados = {};
    cambiarMesas({
      mesas: nuevas,
      personas: personas.map((p) => {
        if (!p.mesa) return p;
        ocupados[p.mesa] = (ocupados[p.mesa] || 0) + 1;
        const entra =
          p.mesa <= nuevas.cantidad && ocupados[p.mesa] <= nuevas.capacidad;
        return entra ? p : { ...p, mesa: 0 };
      }),
    });
  };

  const sortear = (todos) => {
    if (
      todos &&
      asisten.some((p) => p.mesa) &&
      !window.confirm(
        "Se van a cambiar todas las mesas, también las elegidas a mano. ¿Continuar?"
      )
    )
      return;
    const base = todos ? personas.map((p) => ({ ...p, mesa: 0 })) : personas;
    cambiarMesas({ personas: asignarAlAzar(base, mesas) });
  };

  const enviarMesas = async () => {
    const asignaciones = Object.fromEntries(personas.map((p) => [p.id, p.mesa]));
    if (await ejecutar(() => guardarMesas(mesas, asignaciones))) {
      setSinGuardar(false);
    }
  };

  const enviarPersona = async (e) => {
    e.preventDefault();
    const persona = {
      ...editando,
      nombre: editando.nombre.trim(),
      mesa: editando.asiste ? editando.mesa : 0,
    };
    if (!persona.nombre) {
      setError("Falta el nombre.");
      return;
    }
    if (!(await ejecutar(() => guardarPersona(persona)))) return;
    setDatos((d) => ({
      ...d,
      personas: d.personas.some((p) => p.id === persona.id)
        ? d.personas.map((p) => (p.id === persona.id ? persona : p))
        : [...d.personas, persona],
    }));
    setEditando(null);
  };

  const borrar = async (p) => {
    if (!window.confirm(`¿Eliminar a ${p.nombre}?`)) return;
    if (!(await ejecutar(() => borrarPersona(p.id)))) return;
    setDatos((d) => ({
      ...d,
      personas: d.personas.filter((x) => x.id !== p.id),
    }));
  };

  const abrirEdicion = (persona) => {
    setError("");
    setEditando(persona);
  };

  const campoMesas = (campo, etiqueta) => (
    <label className="campo">
      <span>{etiqueta}</span>
      <input
        type="number"
        min="1"
        max="100"
        className="form-control"
        key={mesas[campo]}
        defaultValue={mesas[campo]}
        onBlur={(e) => {
          configurar(campo, e.target.value);
          if (!e.target.validity.valid || !e.target.value) {
            e.target.value = mesas[campo];
          }
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </label>
  );

  const tarjetaMesa = (n, gente) => (
    <section
      key={n}
      className={n ? "mesa" : "mesa sin-mesa"}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        mover(e.dataTransfer.getData("text/plain"), n);
      }}
    >
      <h3>
        {n ? `Mesa ${n}` : "Sin mesa"}
        <span>{n ? `${gente.length} de ${mesas.capacidad}` : gente.length}</span>
      </h3>
      <ul>
        {gente.map((p) => (
          <li
            key={p.id}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
          >
            <div>
              {p.nombre}
              <small>{detalle(p)}</small>
            </div>
            <select
              aria-label={`Mesa de ${p.nombre}`}
              value={p.mesa}
              onChange={(e) => mover(p.id, Number(e.target.value))}
            >
              <option value={0}>Sin mesa</option>
              {numeros.map((m) => (
                <option
                  key={m}
                  value={m}
                  disabled={m !== p.mesa && enMesa(m).length >= mesas.capacidad}
                >
                  Mesa {m}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      {!gente.length && (
        <p className="vacio">{n ? "Libre" : "No queda nadie sin ubicar"}</p>
      )}
    </section>
  );

  return (
    <main className="organizador formulario">
      <header>
        <h1>{config.novios}</h1>
        <div className="acciones">
          <button className="btn-oliva claro" onClick={actualizar} disabled={ocupado}>
            Actualizar
          </button>
          {!modoPrueba && (
            <button className="btn-texto" onClick={cerrarSesion} disabled={ocupado}>
              Cerrar sesión
            </button>
          )}
        </div>
      </header>
      {modoPrueba && (
        <p className="aviso-prueba">
          Modo prueba: los datos están solo en este navegador.
        </p>
      )}

      <dl className="resumen">
        {[
          ["Confirmados", asisten.length],
          ["No asisten", personas.length - asisten.length],
          ["Menores de 3 años", personas.filter(FILTROS["Menores de 3 años"]).length],
          ["Comida especial", personas.filter(comidaEspecial).length],
          ["Sin mesa", sinMesa.length],
          ...Object.entries(conteo),
        ].map(([nombre, total]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{total}</dd>
          </div>
        ))}
      </dl>

      <nav>
        {[
          ["invitados", "Invitados"],
          ["mesas", "Mesas"],
          ["canciones", "Canciones y mensajes"],
        ].map(([id, nombre]) => (
          <button
            key={id}
            aria-current={vista === id ? "page" : undefined}
            onClick={() => setVista(id)}
          >
            {nombre}
          </button>
        ))}
      </nav>
      {!editando && mensajeError}

      {vista === "invitados" && (
        <>
          <button
            className="btn-oliva"
            onClick={() =>
              abrirEdicion({
                ...personaVacia,
                id: nuevoId(),
                grupo: nuevoId(),
                mesa: 0,
              })
            }
          >
            + Agregar invitado
          </button>
          {!personas.length && <p className="vacio">Todavía no hay respuestas.</p>}
          {personas.length > 0 && (
            <div className="filtros" role="group" aria-label="Filtrar invitados">
              {Object.keys(FILTROS).map((f) => (
                <button key={f} aria-pressed={f === filtro} onClick={() => setFiltro(f)}>
                  {f} ({personas.filter(FILTROS[f]).length})
                </button>
              ))}
            </div>
          )}
          <ul className="invitados">
            {personas.filter(FILTROS[filtro]).map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nombre}</strong>
                  <span className={p.asiste ? "estado si" : "estado no"}>
                    {p.asiste ? "Confirmado" : "No asiste"}
                  </span>
                  <small>
                    {p.asiste
                      ? `${detalle(p)} · ${p.mesa ? `Mesa ${p.mesa}` : "Sin mesa"}`
                      : p.mensaje}
                  </small>
                </div>
                <button
                  className="btn-texto"
                  aria-label={`Editar a ${p.nombre}`}
                  onClick={() =>
                    abrirEdicion({ ...p, menu: p.menu || config.menus[0] })
                  }
                >
                  Editar
                </button>
                <button
                  className="btn-texto"
                  aria-label={`Eliminar a ${p.nombre}`}
                  disabled={ocupado}
                  onClick={() => borrar(p)}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {vista === "mesas" && (
        <>
          <div className="barra-mesas">
            {campoMesas("cantidad", "Cantidad de mesas")}
            {campoMesas("capacidad", "Lugares por mesa")}
            <button
              className="btn-oliva claro"
              onClick={() => sortear(false)}
              disabled={!sinMesa.length}
            >
              Ubicar al azar a los que faltan
            </button>
            <button
              className="btn-oliva claro"
              onClick={() => sortear(true)}
              disabled={!asisten.length}
            >
              Sortear todas las mesas
            </button>
            <button
              className="btn-oliva"
              onClick={enviarMesas}
              disabled={!sinGuardar || ocupado}
            >
              {sinGuardar ? "Guardar mesas" : "Mesas guardadas"}
            </button>
          </div>
          <p className="ayuda">
            Para ubicar a mano, elegí la mesa al lado de cada nombre o arrastralo
            con el mouse. El sorteo mantiene juntos a los que confirmaron juntos.
          </p>
          {asisten.length > lugares && (
            <p className="aviso-error">
              Hay {asisten.length} invitados y {lugares} lugares. Agregá mesas.
            </p>
          )}
          <div className="mesas">
            {tarjetaMesa(0, sinMesa)}
            {numeros.map((n) => tarjetaMesa(n, enMesa(n)))}
          </div>
        </>
      )}

      {vista === "canciones" && (
        <ul className="invitados">
          {personas
            .filter((p) => p.canciones || p.mensaje)
            .map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nombre}</strong>
                  {p.canciones && <p className="canciones">{p.canciones}</p>}
                  {p.mensaje && <p>“{p.mensaje}”</p>}
                </div>
              </li>
            ))}
          {!personas.some((p) => p.canciones || p.mensaje) && (
            <li className="vacio">Todavía no hay sugerencias.</li>
          )}
        </ul>
      )}

      {editando && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Datos del invitado"
        >
          <form className="modal-content" onSubmit={enviarPersona}>
            <label className="campo">
              <span>Nombre y apellido</span>
              <input
                className="form-control"
                required
                autoFocus
                maxLength={80}
                value={editando.nombre}
                onChange={(e) => setEditando({ ...editando, nombre: e.target.value })}
              />
            </label>
            <label className="opcion">
              <input
                type="checkbox"
                checked={editando.asiste}
                onChange={(e) => setEditando({ ...editando, asiste: e.target.checked })}
              />
              Asiste a la fiesta
            </label>
            {editando.asiste && (
              <CamposMenu
                persona={editando}
                onChange={(c) => setEditando({ ...editando, ...c })}
              />
            )}
            {mensajeError}
            <div className="acciones">
              <button
                type="button"
                className="btn-oliva claro"
                onClick={() => abrirEdicion(null)}
              >
                Cancelar
              </button>
              <button className="btn-oliva" disabled={ocupado}>
                {ocupado ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default Organizador;

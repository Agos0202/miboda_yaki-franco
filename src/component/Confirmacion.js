import React, { useEffect, useRef, useState } from "react";
import config from "../config";
import {
  confirmar,
  disponible,
  guardarLocal,
  leerLocal,
  modoPrueba,
  nuevoId,
} from "../api";
import CamposMenu, { personaVacia } from "./CamposMenu";
import { IconoBrindis, IconoCarta, IconoRama } from "./Iconos";
import "../style/formularios.css";

// Las respuestas de prueba no se mezclan con las reales.
const RECUERDO = modoPrueba ? "confirmacion-prueba" : "confirmacion";
const PASOS = ["Asistencia", "Invitados", "Mensaje"];

const formularioNuevo = () => ({
  grupo: nuevoId(),
  asiste: null,
  personas: [{ ...personaVacia, id: nuevoId() }],
  canciones: "",
  mensaje: "",
});

function Confirmacion() {
  const [form, setForm] = useState(() => leerLocal(RECUERDO, null) || formularioNuevo());
  const [enviado, setEnviado] = useState(() => Boolean(leerLocal(RECUERDO, null)));
  const [paso, setPaso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const titulo = useRef(null);
  const vistaAnterior = useRef(`${paso}-${enviado}`);

  // Al cambiar de paso, se vuelve al comienzo del formulario.
  useEffect(() => {
    const vista = `${paso}-${enviado}`;
    if (vistaAnterior.current === vista) return;
    vistaAnterior.current = vista;
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.closest("section").scrollIntoView?.({ block: "start" });
  }, [paso, enviado]);

  const cambiar = (cambios) => setForm((f) => ({ ...f, ...cambios }));
  const cambiarPersona = (id, cambios) =>
    setForm((f) => ({
      ...f,
      personas: f.personas.map((p) => (p.id === id ? { ...p, ...cambios } : p)),
    }));

  const irA = (n) => {
    setError("");
    setPaso(n);
  };

  const elegir = (asiste) => {
    cambiar({ asiste });
    irA(1);
  };

  const avanzar = async (e) => {
    e.preventDefault();
    setError("");
    if (form.personas.some((p) => !p.nombre.trim())) {
      setError("Completá el nombre de cada persona.");
      return;
    }
    if (paso === 1) {
      irA(2);
      return;
    }
    setEnviando(true);
    try {
      await confirmar(form);
      guardarLocal(RECUERDO, form);
      setEnviado(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const pasoAsistencia = (
    <>
      <h3 ref={titulo} tabIndex={-1}>¿Nos acompañás?</h3>
      <div className="asistencia">
        <button type="button" aria-pressed={form.asiste === true} onClick={() => elegir(true)}>
          <IconoBrindis />
          Sí, voy
        </button>
        <button type="button" aria-pressed={form.asiste === false} onClick={() => elegir(false)}>
          <IconoCarta />
          No puedo ir
        </button>
      </div>
    </>
  );

  const pasoInvitados = (
    <>
      <h3 ref={titulo} tabIndex={-1}>
        {form.asiste ? "¿Quiénes vienen?" : "¿Quiénes no pueden venir?"}
      </h3>
      {form.personas.map((p, i) => (
        <section key={p.id} className="persona">
          <div className="persona-titulo">
            <h4>{i === 0 ? "Tus datos" : `Acompañante ${i}`}</h4>
            {i > 0 && (
              <button
                type="button"
                className="btn-texto"
                aria-label={`Quitar acompañante ${i}`}
                onClick={() =>
                  cambiar({ personas: form.personas.filter((x) => x.id !== p.id) })
                }
              >
                Quitar
              </button>
            )}
          </div>
          <label className="campo">
            <span>Nombre y apellido</span>
            <input
              className="form-control"
              required
              maxLength={80}
              autoComplete={i === 0 ? "name" : "off"}
              value={p.nombre}
              onChange={(e) => cambiarPersona(p.id, { nombre: e.target.value })}
            />
          </label>
          {form.asiste && (
            <CamposMenu persona={p} onChange={(c) => cambiarPersona(p.id, c)} />
          )}
        </section>
      ))}
      {form.personas.length < config.maxPersonas && (
        <button
          type="button"
          className="btn-agregar"
          onClick={() =>
            cambiar({ personas: [...form.personas, { ...personaVacia, id: nuevoId() }] })
          }
        >
          + Agregar acompañante
        </button>
      )}
    </>
  );

  const pasoMensaje = (
    <>
      <h3 ref={titulo} tabIndex={-1}>
        {form.asiste ? "Música y mensaje" : "Dejanos un mensaje"}
      </h3>
      {form.asiste && (
        <label className="campo">
          <span>¿Qué canciones no pueden faltar? (opcional)</span>
          <textarea
            className="form-control"
            rows={4}
            maxLength={500}
            placeholder="Canción y artista, una por renglón"
            value={form.canciones}
            onChange={(e) => cambiar({ canciones: e.target.value })}
          />
        </label>
      )}
      <label className="campo">
        <span>Mensaje para los novios (opcional)</span>
        <textarea
          className="form-control"
          rows={3}
          maxLength={500}
          value={form.mensaje}
          onChange={(e) => cambiar({ mensaje: e.target.value })}
        />
      </label>
    </>
  );

  let contenido;
  if (!disponible) {
    contenido = <p>Muy pronto vas a poder confirmar tu asistencia desde acá.</p>;
  } else if (enviado) {
    contenido = (
      <div className="gracias">
        {form.asiste ? <IconoBrindis /> : <IconoCarta />}
        <h3 ref={titulo} tabIndex={-1}>
          {form.asiste ? "¡Gracias por confirmar!" : "¡Gracias por avisarnos!"}
        </h3>
        <p>
          {form.asiste
            ? `Te esperamos el ${config.fechaLarga}.`
            : "Te vamos a extrañar en la fiesta."}
        </p>
        <ul>
          {form.personas.map((p) => (
            <li key={p.id}>{p.nombre}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn-oliva claro"
          onClick={() => {
            irA(0);
            setEnviado(false);
          }}
        >
          Modificar mi respuesta
        </button>
      </div>
    );
  } else {
    contenido = (
      <form onSubmit={avanzar}>
        <ol className="pasos">
          {PASOS.map((nombre, i) => (
            <li
              key={nombre}
              className={i <= paso ? "hecho" : ""}
              aria-current={i === paso ? "step" : undefined}
            >
              {nombre}
            </li>
          ))}
        </ol>
        {[pasoAsistencia, pasoInvitados, pasoMensaje][paso]}
        {error && <p className="aviso-error" role="alert">{error}</p>}
        {paso > 0 && (
          <div className="navegacion">
            <button
              type="button"
              className="btn-oliva claro"
              disabled={enviando}
              onClick={() => irA(paso - 1)}
            >
              Volver
            </button>
            <button type="submit" className="btn-oliva" disabled={enviando}>
              {paso === 1 ? "Continuar" : enviando ? "Enviando…" : "Enviar respuesta"}
            </button>
          </div>
        )}
      </form>
    );
  }

  return (
    <section className="confirmacion formulario">
      <header>
        <IconoRama />
        <h2>CONFIRMÁ TU ASISTENCIA</h2>
      </header>
      <div className="confirmacion-cuerpo">
        {modoPrueba && (
          <p className="aviso-prueba">
            Modo prueba: las respuestas se guardan solo en este navegador.
          </p>
        )}
        {contenido}
      </div>
    </section>
  );
}

export default Confirmacion;

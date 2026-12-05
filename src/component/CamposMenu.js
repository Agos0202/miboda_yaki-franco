import React, { useId } from "react";
import config from "../config";

export const personaVacia = {
  nombre: "",
  asiste: true,
  menor3: false,
  menu: config.menus[0],
  restricciones: [],
  alergias: "",
  canciones: "",
  mensaje: "",
};

const Opcion = ({ texto, ...input }) => (
  <label className="chip">
    <input {...input} />
    <span>{texto}</span>
  </label>
);

// Edad, menú y preferencias alimentarias de una persona.
function CamposMenu({ persona, onChange }) {
  const id = useId();
  const alternar = (r) =>
    onChange({
      restricciones: persona.restricciones.includes(r)
        ? persona.restricciones.filter((x) => x !== r)
        : [...persona.restricciones, r],
    });

  return (
    <>
      <label className="interruptor">
        <span>Es menor de 3 años</span>
        <input
          type="checkbox"
          checked={persona.menor3}
          onChange={(e) => onChange({ menor3: e.target.checked })}
        />
      </label>
      <fieldset className="campo">
        <legend>Menú</legend>
        <div className="chips">
          {config.menus.map((m) => (
            <Opcion
              key={m}
              type="radio"
              name={id}
              texto={m}
              checked={persona.menu === m}
              onChange={() => onChange({ menu: m })}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="campo">
        <legend>¿Necesita una comida especial?</legend>
        <div className="chips">
          {config.restricciones.map((r) => (
            <Opcion
              key={r}
              type="checkbox"
              texto={r}
              checked={persona.restricciones.includes(r)}
              onChange={() => alternar(r)}
            />
          ))}
        </div>
      </fieldset>
      <label className="campo">
        <span>Alergias u otra indicación (opcional)</span>
        <input
          className="form-control"
          maxLength={200}
          placeholder="Ej.: alergia a los frutos secos"
          value={persona.alergias}
          onChange={(e) => onChange({ alergias: e.target.value })}
        />
      </label>
    </>
  );
}

export default CamposMenu;

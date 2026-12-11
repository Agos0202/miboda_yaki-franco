import React from "react";

// Íconos de línea fina; los colores salen de la paleta (ver .icono en screentwo.css).
const Icono = ({ children }) => (
  <svg className="icono" viewBox="0 0 64 64" aria-hidden="true">
    {children}
  </svg>
);

export const IconoIglesia = () => (
  <Icono>
    <g className="dorado">
      <path d="M32 5v10M28 8.5h8" />
      <circle cx="32" cy="29" r="3.5" />
    </g>
    <path d="M22 56V26l10-11 10 11v30" />
    <path d="M22 35 9 43v13M42 35l13 8v13" />
    <path d="M6 56h52" />
    <path d="M27 56V45a5 5 0 0 1 10 0v11M32 40v16" />
    <path d="M14 56v-7a2 2 0 0 1 4 0v7M46 56v-7a2 2 0 0 1 4 0v7" />
  </Icono>
);

export const IconoBrindis = () => (
  <Icono>
    <g transform="rotate(14 20 36)">
      <path d="M14 16h12l1 14a7 7 0 0 1-14 0zM20 37v17M14 54h12" />
      <path className="dorado" d="M13.4 25h13.2" />
    </g>
    <g transform="rotate(-14 44 36)">
      <path d="M38 16h12l1 14a7 7 0 0 1-14 0zM44 37v17M38 54h12" />
      <path className="dorado" d="M37.4 25h13.2" />
    </g>
    <path
      className="dorado"
      d="M32 12c-3-2.2-5-4-5-6.200a2.600 2.600 0 0 1 5-1 2.600 2.600 0 0 1 5 1c0 2.200-2 4-5 6.200z"
    />
  </Icono>
);

export const IconoVestimenta = () => (
  <Icono>
    <path d="M32 10v-2a3 3 0 1 1 3 3" />
    <path d="M32 13 10 29h44z" />
    <g className="dorado">
      <path d="M32 40 21 34v12zM32 40l11-6v12z" />
      <circle cx="32" cy="40" r="2" />
    </g>
  </Icono>
);

export const IconoTarjeta = () => (
  <Icono>
    <rect x="9" y="17" width="46" height="30" rx="4" />
    <path d="M9 25h46M15 39h14M15 35h8" />
    <path
      className="dorado"
      d="M44 40c-3-2.200-5-4-5-6.200a2.600 2.600 0 0 1 5-1 2.600 2.600 0 0 1 5 1c0 2.200-2 4-5 6.200z"
    />
  </Icono>
);

export const IconoRegalo = () => (
  <Icono>
    <rect x="10" y="24" width="44" height="9" rx="1.500" />
    <path d="M14 33v21h36V33" />
    <g className="dorado">
      <path d="M32 24v30" />
      <path d="M32 24c-4-7-15-9-14-3 .7 3 7 3 14 3zM32 24c4-7 15-9 14-3-.7 3-7 3-14 3z" />
    </g>
  </Icono>
);

export const IconoCarta = () => (
  <Icono>
    <path d="M10 18h44v30H10zM10 19l22 17 22-17M10 47l16-15.500M54 47 38 31.500" />
    <path
      className="dorado"
      d="M32 14c-3-2.200-5-4-5-6.200a2.600 2.600 0 0 1 5-1 2.600 2.600 0 0 1 5 1c0 2.200-2 4-5 6.200z"
    />
  </Icono>
);

// Rama de olivo para encabezados.
export const IconoRama = () => (
  <svg className="rama" viewBox="0 0 150 30" aria-hidden="true">
    {["", "translate(150 0) scale(-1 1)"].map((lado) => (
      <g key={lado} transform={lado}>
        <path d="M68 17C50 22 28 22 8 13" />
        <path d="M56 19c-3-7-9-10-15-10 2 6 8 10 15 10zM42 20c-3-7-9-10-15-10 2 6 8 10 15 10zM28 18.500C25 12 19 9 13 9c2 5 8 9 15 9.500zM50 20c-4 5-9 7-15 6 3-4 9-6 15-6zM35 20c-4 5-9 6-15 5 3-4 9-5 15-5z" />
      </g>
    ))}
    <path d="M75 21c-4-3-6.500-5-6.500-8a3.300 3.300 0 0 1 6.500-1 3.300 3.300 0 0 1 6.500 1c0 3-2.500 5-6.500 8z" />
  </svg>
);

export const IconoPlay = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 5.500v13a.8.8 0 0 0 1.200.7l10.300-6.500a.8.8 0 0 0 0-1.400L9.200 4.800A.8.8 0 0 0 8 5.500z" />
  </svg>
);

export const IconoPausa = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <rect x="7" y="5" width="3" height="14" rx="1" />
    <rect x="14" y="5" width="3" height="14" rx="1" />
  </svg>
);

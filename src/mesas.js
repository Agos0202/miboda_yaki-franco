const mezclar = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Sienta al azar a quienes no tienen mesa y devuelve la lista actualizada.
// Mantiene juntos a los que confirmaron juntos mientras entren en una mesa, y
// reparte parejo. Quien no tiene lugar queda con mesa 0.
export function asignarAlAzar(personas, { cantidad, capacidad }) {
  const resultado = personas.map((p) => ({
    ...p,
    mesa: p.asiste && p.mesa <= cantidad ? p.mesa : 0,
  }));
  const libres = Array(cantidad + 1).fill(capacidad);
  resultado.forEach((p) => p.mesa && libres[p.mesa]--);

  const grupos = new Map();
  resultado
    .filter((p) => p.asiste && !p.mesa)
    .forEach((p) => grupos.set(p.grupo, [...(grupos.get(p.grupo) || []), p]));

  const mesas = Array.from({ length: cantidad }, (_, i) => i + 1);
  const masVacia = (lista) =>
    mezclar(lista).sort((a, b) => libres[b] - libres[a])[0];
  const tieneFamilia = (mesa, grupo) =>
    resultado.some((p) => p.mesa === mesa && p.grupo === grupo);

  const sentar = (grupo) => {
    let pendientes = grupo;
    while (pendientes.length) {
      const falta = pendientes.length;
      const conLugar = mesas.filter((m) => libres[m] > 0);
      if (!conLugar.length) return;
      const entran = conLugar.filter((m) => libres[m] >= falta);
      const mesa =
        entran.find((m) => tieneFamilia(m, grupo[0].grupo)) ??
        masVacia(entran.length ? entran : conLugar);
      const sentados = pendientes.slice(0, libres[mesa]);
      sentados.forEach((p) => {
        p.mesa = mesa;
      });
      libres[mesa] -= sentados.length;
      pendientes = pendientes.slice(sentados.length);
    }
  };

  // Los grupos grandes primero, que son los más difíciles de ubicar.
  mezclar([...grupos.values()])
    .sort((a, b) => b.length - a.length)
    .forEach(sentar);

  return resultado;
}

import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import Confirmacion from "./component/Confirmacion";
import Organizador from "./component/Organizador";
import { asignarAlAzar } from "./mesas";

// Los tests nunca usan la base real.
jest.mock("./config", () => ({
  __esModule: true,
  default: { ...jest.requireActual("./config").default, supabaseUrl: "", supabaseKey: "" },
}));

beforeEach(() => {
  localStorage.clear();
  if (!window.crypto?.getRandomValues) {
    Object.defineProperty(window, "crypto", {
      value: require("crypto").webcrypto,
      configurable: true,
    });
  }
});

const gente = (grupos) =>
  grupos.flatMap((n, g) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${g}-${i}`,
      grupo: `${g}`,
      asiste: true,
      mesa: 0,
    }))
  );

test("la portada muestra a los novios", () => {
  render(<App />);
  expect(screen.getByText("Yaqueline & Franco")).toBeInTheDocument();
});

test("el sorteo respeta la capacidad y mantiene juntos a los grupos", () => {
  for (let i = 0; i < 100; i++) {
    const r = asignarAlAzar(gente([4, 4, 3, 2, 2, 1]), { cantidad: 4, capacidad: 5 });
    const porMesa = [1, 2, 3, 4].map((m) => r.filter((p) => p.mesa === m).length);
    expect(Math.max(...porMesa)).toBeLessThanOrEqual(5);
    expect(r.every((p) => p.mesa > 0)).toBe(true);
    const mesasPorGrupo = ["0", "1", "2"].map(
      (g) => new Set(r.filter((p) => p.grupo === g).map((p) => p.mesa)).size
    );
    expect(mesasPorGrupo).toEqual([1, 1, 1]);
  }
});

test("el sorteo respeta lo elegido a mano y no pasa la capacidad", () => {
  const personas = gente([7]);
  personas[0].mesa = 2;
  personas.push({ id: "x", grupo: "x", asiste: false, mesa: 0 });
  const r = asignarAlAzar(personas, { cantidad: 2, capacidad: 3 });
  expect(r[0].mesa).toBe(2);
  expect(r.filter((p) => p.asiste && !p.mesa)).toHaveLength(1);
  expect(r.find((p) => p.id === "x").mesa).toBe(0);
});

test("una confirmación llega al organizador y al modificarla no se duplica", async () => {
  const { unmount } = render(<Confirmacion />);
  const escribirNombre = (value) =>
    fireEvent.change(screen.getByLabelText("Nombre y apellido"), { target: { value } });

  fireEvent.click(screen.getByText("Sí, voy"));
  escribirNombre("Ana Paz");
  fireEvent.click(screen.getByLabelText("Vegetariano"));
  fireEvent.click(screen.getByLabelText("Es menor de 3 años"));
  fireEvent.click(screen.getByLabelText("Celiaquía (sin TACC)"));
  fireEvent.click(screen.getByText("Continuar"));
  fireEvent.click(screen.getByText("Enviar respuesta"));
  fireEvent.click(await screen.findByText("Modificar mi respuesta"));
  fireEvent.click(screen.getByText("Sí, voy"));
  escribirNombre("Ana Paz Ruiz");
  fireEvent.click(screen.getByText("Continuar"));
  fireEvent.click(screen.getByText("Enviar respuesta"));
  await screen.findByText("¡Gracias por confirmar!");
  unmount();

  render(<Organizador />);
  fireEvent.click(screen.getByText("Entrar"));
  expect(await screen.findByText("Ana Paz Ruiz")).toBeInTheDocument();
  expect(screen.queryByText("Ana Paz")).not.toBeInTheDocument();
  expect(
    screen.getByText("Menor de 3 años · Vegetariano · Celiaquía (sin TACC) · Sin mesa")
  ).toBeInTheDocument();
  fireEvent.click(screen.getByText("Menores de 3 años (1)"));
  expect(screen.getByText("Ana Paz Ruiz")).toBeInTheDocument();
  fireEvent.click(screen.getByText("No asisten (0)"));
  expect(screen.queryByText("Ana Paz Ruiz")).not.toBeInTheDocument();
});

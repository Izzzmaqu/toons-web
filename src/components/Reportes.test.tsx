import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TEXTOS } from "@/lib/textos";
import type { FilaActividadUsuario, FilaPopularidadObra } from "@/lib/tipos";
import { ActividadUsuarios, PopularidadObras } from "./Reportes";

const textos = TEXTOS.reportes;

function filaObra(obraId: number, titulo: string, lecturas: number): FilaPopularidadObra {
  return { obraId, titulo, capitulos: 2, lecturas, favoritos: 1, promedioCalificacion: null, comentarios: 3 };
}

function filaUsuario(usuarioId: number, nombre: string, lecturas: number): FilaActividadUsuario {
  return {
    usuarioId, nombre, rol: "lector", lecturas, favoritos: 0,
    comentarios: 0, calificaciones: 0, totalActividad: lecturas,
  };
}

describe("Reportes", () => {
  it("muestra el resumen, el ranking y el detalle completo de las obras", () => {
    const filas = [
      { ...filaObra(7, "Primera obra", 12), promedioCalificacion: 4.256 },
      { ...filaObra(1, "Obra empatada A", 8), promedioCalificacion: 5 },
      filaObra(2, "Obra empatada B", 8),
      filaObra(9, "Cuarta obra", 5),
      filaObra(3, "Quinta obra", 2),
      filaObra(4, "Sexta obra", 1),
      filaObra(5, "Sin lecturas", 0),
    ];
    render(<PopularidadObras datos={{ resumen: { totalObras: 7, totalLecturas: 36, totalFavoritos: 7 }, filas }} />);

    const seccion = screen.getByRole("region", { name: textos.popularidad.titulo });
    expect(within(seccion).getAllByRole("term").map((elemento) => elemento.textContent))
      .toEqual([textos.obras, textos.lecturas, textos.favoritos]);
    expect(within(seccion).getAllByRole("definition").map((elemento) => elemento.textContent))
      .toEqual(["7", "36", "7"]);
    const grafico = within(screen.getByRole("figure", { name: textos.popularidad.grafico }));
    expect(grafico.getAllByRole("listitem").map((elemento) => elemento.textContent))
      .toEqual(["Primera obra12", "Obra empatada A8", "Obra empatada B8", "Cuarta obra5", "Quinta obra2"]);
    const tabla = within(screen.getByRole("table", { name: textos.popularidad.detalle }));
    expect(tabla.getAllByRole("columnheader").map((elemento) => elemento.textContent)).toEqual([
      textos.posicion, textos.obra, textos.capitulos, textos.lecturas, textos.favoritos, textos.promedio, textos.comentarios,
    ]);
    expect(tabla.getAllByRole("rowheader").map((elemento) => elemento.textContent)).toEqual(filas.map((fila) => fila.titulo));
    const primera = within(tabla.getAllByRole("row")[1]);
    expect(primera.getAllByRole("cell").map((elemento) => elemento.textContent)).toEqual(["1", "2", "12", "1", "4,26", "3"]);
    expect(within(tabla.getAllByRole("row")[2]).getAllByRole("cell")[4]).toHaveTextContent(/^5$/);
    expect(within(tabla.getAllByRole("row")[7]).getAllByRole("cell").map((elemento) => elemento.textContent))
      .toEqual(["7", "2", "0", "1", textos.sinCalificaciones, "3"]);
  });

  it("muestra la actividad, el rol y el detalle incluso para cuentas en cero", () => {
    const filas = [
      { ...filaUsuario(9, "Ana", 5), rol: "administrador", favoritos: 2, comentarios: 1, calificaciones: 1, totalActividad: 9 },
      filaUsuario(1, "Bruno", 8),
      filaUsuario(3, "Carlos", 8),
      filaUsuario(2, "Daniela", 5),
      filaUsuario(4, "Eva", 2),
      filaUsuario(8, "Fernando", 1),
      filaUsuario(6, "Gina", 0),
    ];
    render(<ActividadUsuarios datos={{ resumen: { totalUsuarios: 7, usuariosConActividad: 6, totalLecturas: 29 }, filas }} />);

    const seccion = screen.getByRole("region", { name: textos.actividad.titulo });
    expect(within(seccion).getAllByRole("term").map((elemento) => elemento.textContent))
      .toEqual([textos.usuarios, textos.usuariosConActividad, textos.lecturas]);
    expect(within(seccion).getAllByRole("definition").map((elemento) => elemento.textContent))
      .toEqual(["7", "6", "29"]);
    const grafico = within(screen.getByRole("figure", { name: textos.actividad.grafico }));
    expect(grafico.getAllByRole("listitem").map((elemento) => elemento.textContent))
      .toEqual(["Ana9", "Bruno8", "Carlos8", "Daniela5", "Eva2"]);
    const tabla = within(screen.getByRole("table", { name: textos.actividad.detalle }));
    expect(tabla.getAllByRole("columnheader").map((elemento) => elemento.textContent)).toEqual([
      textos.usuario, textos.rol, textos.lecturas, textos.favoritos, textos.comentarios, textos.calificaciones, textos.totalActividad,
    ]);
    expect(tabla.getAllByRole("rowheader").map((elemento) => elemento.textContent)).toEqual(filas.map((fila) => fila.nombre));
    expect(within(tabla.getAllByRole("row")[1]).getAllByRole("cell").map((elemento) => elemento.textContent))
      .toEqual([textos.administrador, "5", "2", "1", "1", "9"]);
    expect(within(tabla.getAllByRole("row")[7]).getAllByRole("cell").map((elemento) => elemento.textContent))
      .toEqual([textos.lector, "0", "0", "0", "0", "0"]);
  });

  it("conserva los indicadores en cero cuando ambas listas están vacías", () => {
    render(
      <>
        <PopularidadObras datos={{ resumen: { totalObras: 0, totalLecturas: 0, totalFavoritos: 0 }, filas: [] }} />
        <ActividadUsuarios datos={{ resumen: { totalUsuarios: 0, usuariosConActividad: 0, totalLecturas: 0 }, filas: [] }} />
      </>,
    );
    expect(screen.getByText(textos.popularidad.sinFilas)).toBeInTheDocument();
    expect(screen.getByText(textos.actividad.sinFilas)).toBeInTheDocument();
    expect(screen.getAllByRole("definition").map((elemento) => elemento.textContent)).toEqual(Array(6).fill("0"));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("figure")).not.toBeInTheDocument();
  });

  it("muestra las filas sin actividad y reemplaza las barras por un mensaje", () => {
    render(
      <>
        <PopularidadObras datos={{
          resumen: { totalObras: 1, totalLecturas: 0, totalFavoritos: 1 },
          filas: [filaObra(1, "Obra sin lecturas", 0)],
        }} />
        <ActividadUsuarios datos={{
          resumen: { totalUsuarios: 1, usuariosConActividad: 0, totalLecturas: 0 },
          filas: [filaUsuario(1, "Cuenta inactiva", 0)],
        }} />
      </>,
    );

    expect(screen.getByText(textos.popularidad.sinActividad)).toBeInTheDocument();
    expect(screen.getByText(textos.actividad.sinActividad)).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Obra sin lecturas" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Cuenta inactiva" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });
});

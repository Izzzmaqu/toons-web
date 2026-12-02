import type { ReactNode } from "react";
import { ROL_ADMINISTRADOR } from "@/lib/constantes";
import { TEXTOS } from "@/lib/textos";
import type { ReporteActividadUsuarios, ReportePopularidadObras } from "@/lib/tipos";

const textos = TEXTOS.reportes;
const formatoPromedio = new Intl.NumberFormat("es-CR", { maximumFractionDigits: 2 });
const estiloTarjeta = "rounded-lg border border-texto/10 bg-white";
const estiloNumero = "px-4 py-3 text-right tabular-nums";

function ResumenReporte({ indicadores }: { indicadores: readonly (readonly [string, number])[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {indicadores.map(([etiqueta, valor]) => (
        <div key={etiqueta} className={`${estiloTarjeta} px-4 py-3`}>
          <dt className="text-sm font-medium">{etiqueta}</dt>
          <dd className="mt-1 text-2xl font-bold text-primario tabular-nums">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

type Barra = { id: number; nombre: string; cantidad: number };

function GraficoBarras({
  id,
  titulo,
  unidad,
  sinActividad,
  barras,
  color,
}: {
  id: string;
  titulo: string;
  unidad: string;
  sinActividad: string;
  barras: Barra[];
  color: "bg-primario" | "bg-acento";
}) {
  // La API ya devuelve el ranking. Solo se descartan los ceros y se toman las primeras cinco filas.
  const visibles = barras.filter((barra) => barra.cantidad > 0).slice(0, 5);

  return (
    <figure aria-labelledby={id} className={`${estiloTarjeta} space-y-3 p-4`}>
      <figcaption id={id} className="font-semibold">{titulo}</figcaption>
      {visibles.length === 0 ? (
        <p className="text-sm">{sinActividad}</p>
      ) : (
        <>
          <p className="text-sm text-texto/75">{unidad}</p>
          <ul role="list" className="space-y-3">
            {visibles.map(({ id, nombre, cantidad }) => (
              <li key={id}>
                <div className="mb-1 flex justify-between gap-4 text-sm">
                  <span className="min-w-0 wrap-break-word">{nombre}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{cantidad}</span>
                </div>
                <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-fondo">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${cantidad / visibles[0].cantidad * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  );
}

function TablaReporte({
  titulo,
  columnas,
  children,
}: {
  titulo: string;
  columnas: readonly string[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={titulo}
      tabIndex={0}
      className={`${estiloTarjeta} overflow-x-auto focus-visible:outline-2 focus-visible:outline-primario`}
    >
      <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead className="border-b border-texto/10 bg-fondo">
          <tr>
            {columnas.map((columna, indice) => (
              <th key={columna} scope="col" className={indice < 2 ? "px-4 py-3" : "px-4 py-3 text-right"}>
                {columna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-texto/10">{children}</tbody>
      </table>
    </div>
  );
}

function MensajeReporte({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <p className={`${estiloTarjeta} p-4 text-sm ${error ? "text-peligro" : ""}`} role={error ? "alert" : undefined}>
      {children}
    </p>
  );
}

export function PopularidadObras({ datos }: { datos: ReportePopularidadObras | null }) {
  const { popularidad } = textos;
  return (
    <section aria-labelledby="popularidad-obras" className="min-w-0 space-y-4">
      <h2 id="popularidad-obras" className="text-xl font-semibold">{popularidad.titulo}</h2>
      {datos ? (
        <>
          <ResumenReporte indicadores={[
            [textos.obras, datos.resumen.totalObras],
            [textos.lecturas, datos.resumen.totalLecturas],
            [textos.favoritos, datos.resumen.totalFavoritos],
          ]} />
          {datos.filas.length === 0 ? (
            <MensajeReporte>{popularidad.sinFilas}</MensajeReporte>
          ) : (
            <>
              <GraficoBarras
                id="grafico-popularidad"
                titulo={popularidad.grafico}
                unidad={textos.lecturas}
                sinActividad={popularidad.sinActividad}
                barras={datos.filas.map((fila) => ({ id: fila.obraId, nombre: fila.titulo, cantidad: fila.lecturas }))}
                color="bg-primario"
              />
              <TablaReporte titulo={popularidad.detalle} columnas={[
                textos.posicion, textos.obra, textos.capitulos, textos.lecturas,
                textos.favoritos, textos.promedio, textos.comentarios,
              ]}>
                {datos.filas.map((fila, indice) => (
                  <tr key={fila.obraId}>
                    <td className="px-4 py-3 tabular-nums">{indice + 1}</td>
                    <th scope="row" className="px-4 py-3 font-medium">{fila.titulo}</th>
                    <td className={estiloNumero}>{fila.capitulos}</td>
                    <td className={estiloNumero}>{fila.lecturas}</td>
                    <td className={estiloNumero}>{fila.favoritos}</td>
                    <td className={estiloNumero}>
                      {fila.promedioCalificacion === null
                        ? textos.sinCalificaciones
                        : formatoPromedio.format(fila.promedioCalificacion)}
                    </td>
                    <td className={estiloNumero}>{fila.comentarios}</td>
                  </tr>
                ))}
              </TablaReporte>
            </>
          )}
        </>
      ) : (
        <MensajeReporte error>{popularidad.error}</MensajeReporte>
      )}
    </section>
  );
}

function nombreDeRol(rol: string) {
  if (rol === ROL_ADMINISTRADOR) return textos.administrador;
  if (rol === "lector") return textos.lector;
  return rol;
}

export function ActividadUsuarios({ datos }: { datos: ReporteActividadUsuarios | null }) {
  const { actividad } = textos;
  return (
    <section aria-labelledby="actividad-usuarios" className="min-w-0 space-y-4">
      <h2 id="actividad-usuarios" className="text-xl font-semibold">{actividad.titulo}</h2>
      {datos ? (
        <>
          <ResumenReporte indicadores={[
            [textos.usuarios, datos.resumen.totalUsuarios],
            [textos.usuariosConActividad, datos.resumen.usuariosConActividad],
            [textos.lecturas, datos.resumen.totalLecturas],
          ]} />
          {datos.filas.length === 0 ? (
            <MensajeReporte>{actividad.sinFilas}</MensajeReporte>
          ) : (
            <>
              <GraficoBarras
                id="grafico-actividad"
                titulo={actividad.grafico}
                unidad={actividad.unidadGrafico}
                sinActividad={actividad.sinActividad}
                barras={datos.filas.map((fila) => ({ id: fila.usuarioId, nombre: fila.nombre, cantidad: fila.totalActividad }))}
                color="bg-acento"
              />
              <TablaReporte titulo={actividad.detalle} columnas={[
                textos.usuario, textos.rol, textos.lecturas, textos.favoritos,
                textos.comentarios, textos.calificaciones, textos.totalActividad,
              ]}>
                {datos.filas.map((fila) => (
                  <tr key={fila.usuarioId}>
                    <th scope="row" className="px-4 py-3 font-medium">{fila.nombre}</th>
                    <td className="px-4 py-3">{nombreDeRol(fila.rol)}</td>
                    <td className={estiloNumero}>{fila.lecturas}</td>
                    <td className={estiloNumero}>{fila.favoritos}</td>
                    <td className={estiloNumero}>{fila.comentarios}</td>
                    <td className={estiloNumero}>{fila.calificaciones}</td>
                    <td className={`${estiloNumero} font-semibold`}>{fila.totalActividad}</td>
                  </tr>
                ))}
              </TablaReporte>
            </>
          )}
        </>
      ) : (
        <MensajeReporte error>{actividad.error}</MensajeReporte>
      )}
    </section>
  );
}

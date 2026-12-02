import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Encabezado } from "@/components/Encabezado";
import { ActividadUsuarios, PopularidadObras } from "@/components/Reportes";
import { obtenerActividadUsuarios, obtenerPerfil, obtenerPopularidadObras } from "@/lib/api";
import { NOMBRE_COOKIE_SESION, ROL_ADMINISTRADOR } from "@/lib/constantes";
import { TEXTOS } from "@/lib/textos";

export default async function PaginaReportes() {
  const almacen = await cookies();
  const token = almacen.get(NOMBRE_COOKIE_SESION)?.value;
  const perfil = token ? await obtenerPerfil(token) : null;
  if (!token || !perfil) redirect("/login");
  if (perfil.rol !== ROL_ADMINISTRADOR) redirect("/");

  const [popularidad, actividad] = await Promise.all([
    obtenerPopularidadObras(token),
    obtenerActividadUsuarios(token),
  ]);

  // La API puede rechazar la sesión aunque la consulta previa del perfil haya sido válida.
  if (popularidad.estado === "sin-sesion" || actividad.estado === "sin-sesion") redirect("/login");
  if (popularidad.estado === "sin-permiso" || actividad.estado === "sin-permiso") redirect("/");

  return (
    <>
      <Encabezado nombreUsuario={perfil.nombre} consulta="" mostrarReportes />
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <h1 className="text-3xl font-bold">{TEXTOS.reportes.titulo}</h1>
        <PopularidadObras datos={popularidad.estado === "disponible" ? popularidad.datos : null} />
        <ActividadUsuarios datos={actividad.estado === "disponible" ? actividad.datos : null} />
      </main>
    </>
  );
}

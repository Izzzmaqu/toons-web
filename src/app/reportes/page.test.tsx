import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOMBRE_COOKIE_SESION } from "@/lib/constantes";
import { TEXTOS } from "@/lib/textos";
import PaginaReportes from "./page";

const { leerCookie, redirigir } = vi.hoisted(() => ({
  leerCookie: vi.fn(),
  redirigir: vi.fn((ruta: string): never => {
    throw new Error(`Redirección a ${ruta}`);
  }),
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: leerCookie }) }));
vi.mock("next/navigation", () => ({
  redirect: redirigir,
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

const api = "http://api.local";
const token = "token-de-prueba";
const perfil = "/api/autenticacion/perfil";
const popularidad = "/api/reportes/popularidad-obras";
const actividad = "/api/reportes/actividad-usuarios";
const respuestaPopularidad = { resumen: { totalObras: 0, totalLecturas: 0, totalFavoritos: 0 }, filas: [] };
const respuestaActividad = { resumen: { totalUsuarios: 0, usuariosConActividad: 0, totalLecturas: 0 }, filas: [] };

describe("Página de reportes", () => {
  const peticion = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("API_URL", api);
    vi.stubGlobal("fetch", peticion);
    leerCookie.mockReset().mockReturnValue({ value: token });
    peticion.mockReset().mockImplementation(async (url) => {
      if (url === api + perfil) return Response.json({ nombre: "Ana", rol: "administrador" });
      if (url === api + popularidad) return Response.json(respuestaPopularidad);
      if (url === api + actividad) return Response.json(respuestaActividad);
      throw new Error("Petición inesperada");
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("redirige al login sin consultar la API cuando falta la cookie", async () => {
    leerCookie.mockReturnValue(undefined);

    await expect(PaginaReportes()).rejects.toThrow("Redirección a /login");

    expect(leerCookie).toHaveBeenCalledWith(NOMBRE_COOKIE_SESION);
    expect(redirigir).toHaveBeenCalledExactlyOnceWith("/login");
    expect(peticion).not.toHaveBeenCalled();
  });

  it("redirige al login si la API rechaza el perfil", async () => {
    peticion.mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(PaginaReportes()).rejects.toThrow("Redirección a /login");

    expect(redirigir).toHaveBeenCalledExactlyOnceWith("/login");
    expect(peticion).toHaveBeenCalledTimes(1);
  });

  it("redirige al lector al inicio sin solicitar ninguno de los reportes", async () => {
    peticion.mockResolvedValueOnce(Response.json({ nombre: "Ana", rol: "lector" }));

    await expect(PaginaReportes()).rejects.toThrow("Redirección a /");

    expect(redirigir).toHaveBeenCalledExactlyOnceWith("/");
    expect(peticion).toHaveBeenCalledTimes(1);
  });

  it("valida primero el perfil y solicita en paralelo ambos reportes con bearer y no-store", async () => {
    const perfilPendiente = Promise.withResolvers<Response>();
    const obrasPendientes = Promise.withResolvers<Response>();
    const usuariosPendientes = Promise.withResolvers<Response>();
    peticion
      .mockReturnValueOnce(perfilPendiente.promise)
      .mockReturnValueOnce(obrasPendientes.promise)
      .mockReturnValueOnce(usuariosPendientes.promise);
    const pagina = PaginaReportes();
    const opciones = { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" };

    await vi.waitFor(() => expect(peticion).toHaveBeenCalledExactlyOnceWith(api + perfil, opciones));
    perfilPendiente.resolve(Response.json({ nombre: "Ana", rol: "administrador" }));

    await vi.waitFor(() => {
      expect(peticion).toHaveBeenNthCalledWith(2, api + popularidad, opciones);
      expect(peticion).toHaveBeenNthCalledWith(3, api + actividad, opciones);
    });
    obrasPendientes.resolve(Response.json(respuestaPopularidad));
    usuariosPendientes.resolve(Response.json(respuestaActividad));
    const { container } = render(await pagina);

    expect(screen.getByRole("heading", { name: TEXTOS.reportes.titulo })).toBeInTheDocument();
    expect(screen.getByText(TEXTOS.reportes.popularidad.sinFilas)).toBeInTheDocument();
    expect(screen.getByText(TEXTOS.reportes.actividad.sinFilas)).toBeInTheDocument();
    expect(container).not.toHaveTextContent(token);
  });

  it.each([
    [401, "/login"],
    [403, "/"],
  ])("redirige si un reporte responde %i después de validar el perfil", async (estado, ruta) => {
    peticion
      .mockResolvedValueOnce(Response.json({ nombre: "Ana", rol: "administrador" }))
      .mockResolvedValueOnce(new Response(null, { status: estado }));

    await expect(PaginaReportes()).rejects.toThrow(`Redirección a ${ruta}`);

    expect(redirigir).toHaveBeenCalledExactlyOnceWith(ruta);
  });

  it("muestra el error del reporte de obras y conserva el reporte de usuarios", async () => {
    peticion
      .mockResolvedValueOnce(Response.json({ nombre: "Ana", rol: "administrador" }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    render(await PaginaReportes());

    expect(screen.getByRole("alert")).toHaveTextContent(TEXTOS.reportes.popularidad.error);
    expect(screen.getByText(TEXTOS.reportes.actividad.sinFilas)).toBeInTheDocument();
  });

  it("conserva el reporte de obras si falla la solicitud de actividad", async () => {
    peticion
      .mockResolvedValueOnce(Response.json({ nombre: "Ana", rol: "administrador" }))
      .mockResolvedValueOnce(Response.json(respuestaPopularidad))
      .mockRejectedValueOnce(new TypeError("Sin conexión"));

    render(await PaginaReportes());

    expect(screen.getByRole("alert")).toHaveTextContent(TEXTOS.reportes.actividad.error);
    expect(screen.getByText(TEXTOS.reportes.popularidad.sinFilas)).toBeInTheDocument();
  });
});

export type Obra = {
  id: number;
  titulo: string;
  descripcion: string;
  portada: string;
  creador: string;
  fechaPublicacion: string;
};

export type Perfil = { nombre: string; rol: string };

export type FilaPopularidadObra = {
  obraId: number;
  titulo: string;
  capitulos: number;
  lecturas: number;
  favoritos: number;
  promedioCalificacion: number | null;
  comentarios: number;
};

export type ReportePopularidadObras = {
  resumen: { totalObras: number; totalLecturas: number; totalFavoritos: number };
  filas: FilaPopularidadObra[];
};

export type FilaActividadUsuario = {
  usuarioId: number;
  nombre: string;
  rol: string;
  lecturas: number;
  favoritos: number;
  comentarios: number;
  calificaciones: number;
  totalActividad: number;
};

export type ReporteActividadUsuarios = {
  resumen: { totalUsuarios: number; usuariosConActividad: number; totalLecturas: number };
  filas: FilaActividadUsuario[];
};

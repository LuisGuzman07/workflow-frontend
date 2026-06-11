export interface Cliente {
  id?: string;
  nombre: string;
  correo: string;
  telefono?: string;
  nit?: string;
  usuarioId?: string;
  politicaIds?: string[];
}

export interface ClienteRequest {
  nombre: string;
  correo: string;
  telefono?: string;
  nit?: string;
  usuarioId?: string;
  politicaIds?: string[];
  crearUsuarioAsociado?: boolean;
  password?: string;
}

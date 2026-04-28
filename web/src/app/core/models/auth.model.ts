export interface LoginRequest {
  correo: string;
  password: string;
}

export interface UsuarioResponse {
  id: string;
  nombre: string;
  correo: string;
  rolId: string;
  areaId: string;
}

export interface LoginResponse {
  mensaje: string;
  usuario: UsuarioResponse;
}

export interface LogoutResponse {
  mensaje: string;
}

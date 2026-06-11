import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Usuario } from '../models/user.model';

export interface UsuarioCreateRequest {
  nombre: string;
  correo: string;
  password: string;
  rolId: string;
  areaId?: string;
}

export interface UsuarioUpdateRequest {
  nombre: string;
  correo: string;
  rolId: string;
  areaId?: string;
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>('/api/usuarios');
  }

  crear(payload: UsuarioCreateRequest) {
    return this.http.post<Usuario>('/api/usuarios', payload);
  }

  actualizar(id: string, payload: UsuarioUpdateRequest) {
    return this.http.put<Usuario>(`/api/usuarios/${id}`, payload);
  }

  eliminar(id: string) {
    return this.http.delete<void>(`/api/usuarios/${id}`);
  }
}

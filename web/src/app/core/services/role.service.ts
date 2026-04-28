import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Rol } from '../models/role.model';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Rol[]> {
    return this.http.get<Rol[]>('/api/roles');
  }

  crear(payload: Rol): Observable<Rol> {
    return this.http.post<Rol>('/api/roles', payload);
  }

  actualizar(id: string, payload: Rol): Observable<Rol> {
    return this.http.put<Rol>(`/api/roles/${id}`, payload);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`/api/roles/${id}`);
  }
}

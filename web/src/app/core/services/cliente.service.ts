import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Cliente, ClienteRequest } from '../models/cliente.model';

@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>('/api/clientes');
  }

  obtenerPorId(id: string): Observable<Cliente> {
    return this.http.get<Cliente>(`/api/clientes/${id}`);
  }

  crear(payload: ClienteRequest): Observable<Cliente> {
    return this.http.post<Cliente>('/api/clientes', payload);
  }

  actualizar(id: string, payload: ClienteRequest): Observable<Cliente> {
    return this.http.put<Cliente>(`/api/clientes/${id}`, payload);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`/api/clientes/${id}`);
  }
}

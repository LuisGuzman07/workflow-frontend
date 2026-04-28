import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PoliticaNegocio, PoliticaNegocioCreateRequest, PoliticaNegocioUpdateRequest } from '../models/politica-negocio.model';

@Injectable({ providedIn: 'root' })
export class PoliticaNegocioService {
  private readonly http = inject(HttpClient);

  listar(): Observable<PoliticaNegocio[]> {
    return this.http.get<PoliticaNegocio[]>('/api/politicas-negocio');
  }

  obtenerPorId(id: string): Observable<PoliticaNegocio> {
    return this.http.get<PoliticaNegocio>(`/api/politicas-negocio/${id}`);
  }

  crear(payload: PoliticaNegocioCreateRequest): Observable<PoliticaNegocio> {
    return this.http.post<PoliticaNegocio>('/api/politicas-negocio', payload);
  }

  actualizar(id: string, payload: PoliticaNegocioUpdateRequest): Observable<PoliticaNegocio> {
    return this.http.put<PoliticaNegocio>(`/api/politicas-negocio/${id}`, payload);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`/api/politicas-negocio/${id}`);
  }
}

import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TramiteService {
  private readonly http = inject(HttpClient);

  iniciarTramite(payload: { usuarioId: string; politicaId: string; comentarios: string }): Observable<any> {
    return this.http.post<any>('/api/tramites/iniciar', payload);
  }

  obtenerSeguimientoCliente(usuarioId: string): Observable<any[]> {
    return this.http.get<any[]>(`/api/tramites/cliente?usuarioId=${encodeURIComponent(usuarioId)}`);
  }

  obtenerTodosLosTramites(): Observable<any[]> {
    return this.http.get<any[]>('/api/tramites');
  }

  obtenerDetalleTramite(id: string): Observable<any> {
    return this.http.get<any>(`/api/tramites/${encodeURIComponent(id)}/detalle`);
  }

  eliminarTramite(id: string): Observable<any> {
    return this.http.delete<any>(`/api/tramites/${encodeURIComponent(id)}`);
  }

}

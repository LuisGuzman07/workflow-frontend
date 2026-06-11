import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

import { SeguimientoTramite, TareaPendiente } from '../models/tarea.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class TareaFuncionarioService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  obtenerTareaPendienteActual(): Observable<TareaPendiente | null> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return of(null);
    }

    return this.http
      .get<TareaPendiente>(`/api/tareas/pendiente?usuarioId=${encodeURIComponent(usuario.id)}`, {
        observe: 'response'
      })
      .pipe(map((response: HttpResponse<TareaPendiente>) => response.status === 204 ? null : (response.body ?? null)));
  }

  obtenerTareasPendientes(): Observable<TareaPendiente[]> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return of([]);
    }

    const usuarioId = encodeURIComponent(usuario.id);
    return this.http.get<TareaPendiente[]>(`/api/tareas/pendientes?usuarioId=${usuarioId}`).pipe(
      catchError(() =>
        this.obtenerTareaPendienteActual().pipe(
          map((tarea) => tarea ? [tarea] : [])
        )
      )
    );
  }

  terminarTarea(pendiente: TareaPendiente, respuesta: Record<string, unknown>): Observable<{ mensaje: string }> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return of({ mensaje: 'Usuario no autenticado' });
    }

    return this.http.post<{ mensaje: string }>('/api/tareas/completar', {
      usuarioId: usuario.id,
      politicaId: pendiente.politicaId,
      areaId: pendiente.areaId,
      nodeId: pendiente.areaForm.laneId,
      respuesta
    });
  }

  obtenerSeguimientoTramites(): Observable<SeguimientoTramite[]> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return of([]);
    }
    return this.http.get<SeguimientoTramite[]>(`/api/tareas/seguimiento?usuarioId=${encodeURIComponent(usuario.id)}`);
  }

  eliminarFormularioCompletado(tareaId: string): Observable<{ mensaje: string }> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return of({ mensaje: 'Usuario no autenticado' });
    }
    return this.http.delete<{ mensaje: string }>(
      `/api/tareas/completadas/${encodeURIComponent(tareaId)}?usuarioId=${encodeURIComponent(usuario.id)}`
    );
  }
}

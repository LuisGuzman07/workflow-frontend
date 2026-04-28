import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';

export interface DashboardCounts {
  politicas: number;
  areas: number;
  usuarios: number;
  tramites: number; // placeholder
  tareasPendientes: number; // placeholder
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  obtenerCounts(): Observable<DashboardCounts> {
    const politicas$ = this.http.get<any[]>('/api/politicas');
    const areas$ = this.http.get<any[]>('/api/areas');
    const usuarios$ = this.http.get<any[]>('/api/usuarios');

    return forkJoin({ politicas: politicas$, areas: areas$, usuarios: usuarios$ }).pipe(
      map(({ politicas, areas, usuarios }) => ({
        politicas: Array.isArray(politicas) ? politicas.length : 0,
        areas: Array.isArray(areas) ? areas.length : 0,
        usuarios: Array.isArray(usuarios) ? usuarios.length : 0,
        tramites: 0,
        tareasPendientes: 0
      }))
    );
  }
}

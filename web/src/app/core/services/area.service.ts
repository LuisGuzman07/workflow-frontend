import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Area } from '../models/area.model';

@Injectable({ providedIn: 'root' })
export class AreaService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Area[]> {
    return this.http.get<Area[]>('/api/areas');
  }

  crear(area: Area) {
    return this.http.post<Area>('/api/areas', area);
  }

  actualizar(id: string, area: Area) {
    return this.http.put<Area>(`/api/areas/${id}`, area);
  }

  eliminar(id: string) {
    return this.http.delete<void>(`/api/areas/${id}`);
  }
}

import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AiGenerateFlowRequest,
  AiGenerateFlowResponse,
  PoliticaColaboradoresResponse,
  PoliticaColaboradoresUpdateRequest,
  PoliticaNegocio,
  PoliticaNegocioCreateRequest,
  PoliticaNegocioUpdateRequest
} from '../models/politica-negocio.model';
import { Usuario } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class PoliticaNegocioService {
  private readonly http = inject(HttpClient);

  listar(): Observable<PoliticaNegocio[]> {
    return this.http.get<PoliticaNegocio[]>('/api/politicas-negocio');
  }

  obtenerPorId(id: string, usuarioSolicitanteId?: string): Observable<PoliticaNegocio> {
    return this.http.get<PoliticaNegocio>(`/api/politicas-negocio/${id}`, {
      params: usuarioSolicitanteId ? { usuarioSolicitanteId } : {}
    });
  }

  crear(payload: PoliticaNegocioCreateRequest): Observable<PoliticaNegocio> {
    return this.http.post<PoliticaNegocio>('/api/politicas-negocio', payload);
  }

  actualizar(id: string, payload: PoliticaNegocioUpdateRequest): Observable<PoliticaNegocio> {
    return this.http.put<PoliticaNegocio>(`/api/politicas-negocio/${id}`, payload);
  }

  obtenerColaboradores(id: string, usuarioSolicitanteId: string): Observable<PoliticaColaboradoresResponse> {
    return this.http.get<PoliticaColaboradoresResponse>(
      `/api/politicas-negocio/${id}/colaboradores`,
      { params: { usuarioSolicitanteId } }
    );
  }

  buscarAdministradoresDisponibles(id: string, usuarioSolicitanteId: string, q = ''): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(
      `/api/politicas-negocio/${id}/colaboradores/disponibles`,
      { params: { usuarioSolicitanteId, q } }
    );
  }

  actualizarColaboradores(
    id: string,
    payload: PoliticaColaboradoresUpdateRequest
  ): Observable<PoliticaColaboradoresResponse> {
    return this.http.put<PoliticaColaboradoresResponse>(`/api/politicas-negocio/${id}/colaboradores`, payload);
  }

  eliminar(id: string, usuarioSolicitanteId: string): Observable<void> {
    return this.http.delete<void>(`/api/politicas-negocio/${id}`, { params: { usuarioSolicitanteId } });
  }

  generarFlujoConIa(payload: AiGenerateFlowRequest): Observable<AiGenerateFlowResponse> {
    return this.http.post<AiGenerateFlowResponse>('/api/ai/generate-flow', payload);
  }

  generarFormularioConIa(payload: {
    nodeId: string;
    nodeLabel: string;
    nodeType: string;
    laneTitle: string;
    policyName: string;
    policyDescription: string;
  }): Observable<{ formName: string; fields: any[] }> {
    return this.http.post<{ formName: string; fields: any[] }>('/api/ai/generate-form', payload);
  }

  generarTodosLosFormulariosConIa(payload: {
    policyName: string;
    policyDescription: string;
    tasks: Array<{ id: string; label: string; laneTitle: string }>;
  }): Observable<Record<string, { formName: string; fields: any[] }>> {
    return this.http.post<Record<string, { formName: string; fields: any[] }>>('/api/ai/generate-all-forms', payload);
  }
}

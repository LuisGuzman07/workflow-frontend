import { Usuario } from './user.model';
import { Area } from './area.model';
import { SwimlaneDiagramState } from '../../shared/components/swimlane-diagram/swimlane-diagram.model';

export interface PoliticaNegocio {
  id?: string;
  nombre: string;
  descripcion?: string;
  diagrama: string;
  areas?: Area[];
  areaForms?: Record<string, unknown>;
  creadorUsuarioId?: string;
  colaboradoresUsuarioIds?: string[];
  estado?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PoliticaNegocioCreateRequest {
  nombre: string;
  descripcion?: string;
  diagrama: string;
  usuarioSolicitanteId: string;
}

export interface PoliticaNegocioUpdateRequest {
  nombre: string;
  descripcion?: string;
  diagrama: string;
  usuarioSolicitanteId: string;
}

export interface PoliticaColaboradoresResponse {
  politicaId: string;
  creadorUsuarioId: string;
  colaboradores: Usuario[];
}

export interface PoliticaColaboradoresUpdateRequest {
  usuarioSolicitanteId: string;
  colaboradoresUsuarioIds: string[];
}

export interface AiGenerateFlowArea {
  id: string;
  title: string;
}

export interface AiGenerateFlowRequest {
  policyName: string;
  description: string;
  areas: AiGenerateFlowArea[];
}

export interface AiGenerateFlowResponse {
  draft: SwimlaneDiagramState;
  summary: string;
  model: string;
}

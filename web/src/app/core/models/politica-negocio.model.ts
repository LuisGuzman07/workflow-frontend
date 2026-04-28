import { Area } from './area.model';

export interface PoliticaNegocio {
  id?: string;
  nombre: string;
  descripcion?: string;
  diagrama: string; // XML del diagrama BPMN
  areas?: Area[]; // Áreas involucradas en el flujo
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PoliticaNegocioCreateRequest {
  nombre: string;
  descripcion?: string;
  diagrama: string;
}

export interface PoliticaNegocioUpdateRequest {
  nombre: string;
  descripcion?: string;
  diagrama: string;
}

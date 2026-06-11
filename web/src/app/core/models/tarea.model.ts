export type FormFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio' | 'checkbox' | 'file' | 'email' | 'phone' | 'matrix';

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  matrixRows?: string[];
  matrixColumns?: string[];
}

export interface AreaForm {
  laneId: string;
  laneTitle: string;
  formName: string;
  fields: FormField[];
}

export interface TareaPendiente {
  politicaId: string;
  politicaNombre: string;
  areaId: string;
  areaForm: AreaForm;
}

export interface SeguimientoTramite {
  tareaId: string;
  politicaId: string;
  politicaNombre: string;
  funcionarioId: string;
  funcionarioNombre: string;
  funcionarioCorreo: string;
  areaId: string;
  areaNombre: string;
  formularioNombre?: string;
  formularioCampos?: Array<Record<string, unknown>>;
  respuesta: Record<string, unknown>;
  completedAt: string;
}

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
  tramiteId?: string;
  tramiteCodigo?: string;
  clienteNombre?: string;
}




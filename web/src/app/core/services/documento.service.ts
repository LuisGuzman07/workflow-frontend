import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { DocumentoUploadResponse } from '../models/documento.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class DocumentoService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  subirArchivo(file: File, tramiteId?: string): Observable<DocumentoUploadResponse> {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      return throwError(() => new Error('Usuario no autenticado'));
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('usuarioId', usuario.id);
    if (tramiteId) {
      formData.append('tramiteId', tramiteId);
    }

    return this.http.post<DocumentoUploadResponse>('/api/documentos/upload', formData);
  }
}

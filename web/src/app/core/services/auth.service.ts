import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { LoginRequest, LoginResponse, LogoutResponse, UsuarioResponse } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storageKey = 'workflow_usuario';

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', payload).pipe(
      tap((response) => this.guardarUsuario(response.usuario))
    );
  }

  getUsuarioActual(): UsuarioResponse | null {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as UsuarioResponse;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.storageKey);
  }

  logout(): Observable<LogoutResponse> {
    return this.http.post<LogoutResponse>('/api/auth/logout', {});
  }

  private guardarUsuario(usuario: UsuarioResponse): void {
    localStorage.setItem(this.storageKey, JSON.stringify(usuario));
  }
}

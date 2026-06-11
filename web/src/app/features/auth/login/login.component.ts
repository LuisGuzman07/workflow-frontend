import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { TareaFuncionarioService } from '../../../core/services/tarea-funcionario.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly tareaFuncionarioService = inject(TareaFuncionarioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly errorMessage = signal('');

  readonly loginForm = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  iniciarSesion(): void {
    if (this.loginForm.invalid || this.loading()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService
      .login(this.loginForm.getRawValue())
      .pipe(
        switchMap(() => this.tareaFuncionarioService.obtenerTareasPendientes()),
        map((tareas) => tareas.length > 0),
        catchError(() => of(false))
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tienePendientes) => {
          this.loading.set(false);
          this.router.navigateByUrl(tienePendientes ? '/tareas/completar' : '/dashboard');
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.obtenerMensajeError(error));
        }
      });
  }

  campoInvalido(nombre: 'correo' | 'password'): boolean {
    const control = this.loginForm.controls[nombre];
    return control.invalid && (control.touched || control.dirty);
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    const backendMessage = error.error?.message;
    if (typeof backendMessage === 'string' && backendMessage.trim()) {
      return backendMessage;
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el backend. Verifica que Spring Boot este corriendo en el puerto 8080.';
    }

    return 'No fue posible iniciar sesion. Revisa tus credenciales.';
  }
}

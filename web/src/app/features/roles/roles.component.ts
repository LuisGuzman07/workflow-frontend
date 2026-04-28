import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Rol } from '../../core/models/role.model';
import { RoleService } from '../../core/services/role.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss'
})
export class RolesComponent {
  private readonly roleService = inject(RoleService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly roles = signal<Rol[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly formOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: ['']
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.loading.set(true);
    this.error.set('');
    this.roleService.listar().subscribe({
      next: (data) => {
        this.roles.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los roles.');
        this.loading.set(false);
      }
    });
  }

  abrirCrear(): void {
    this.editingId.set(null);
    this.form.reset();
    this.formOpen.set(true);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue() as Rol;
    const id = this.editingId();
    const request$ = id
      ? this.roleService.actualizar(id, payload)
      : this.roleService.crear(payload);

    request$.subscribe({
      next: () => {
        this.cerrarFormulario();
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set(id ? 'No se pudo actualizar el rol.' : 'No se pudo crear el rol.');
      }
    });
  }

  editar(rol: Rol): void {
    if (!rol.id) {
      return;
    }

    this.error.set('');
    this.editingId.set(rol.id);
    this.form.patchValue({
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? ''
    });
    this.formOpen.set(true);
  }

  cerrarFormulario(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.form.reset();
  }

  eliminar(rol: Rol): void {
    if (!rol.id) {
      return;
    }

    const confirmado = confirm(`¿Eliminar el rol "${rol.nombre}"?`);
    if (!confirmado) {
      return;
    }

    this.roleService.eliminar(rol.id).subscribe({
      next: () => {
        if (this.editingId() === rol.id) {
          this.cerrarFormulario();
        }
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo eliminar el rol.');
      }
    });
  }
}

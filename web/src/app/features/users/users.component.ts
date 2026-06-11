import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Area } from '../../core/models/area.model';
import { Rol } from '../../core/models/role.model';
import { Usuario } from '../../core/models/user.model';
import { AreaService } from '../../core/services/area.service';
import { RoleService } from '../../core/services/role.service';
import { UserService, UsuarioCreateRequest, UsuarioUpdateRequest } from '../../core/services/user.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss'
})
export class UsersComponent {
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly areaService = inject(AreaService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly users = signal<Usuario[]>([]);
  readonly roles = signal<Rol[]>([]);
  readonly areas = signal<Area[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly formOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(6)]],
    rolId: ['', [Validators.required]],
    areaId: ['']
  });

  constructor() {
    this.cargarCatalogos();
    this.cargar();
  }

  cargar() {
    this.loading.set(true);
    this.error.set('');
    this.userService.listar().subscribe({
      next: (data) => {
        this.users.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los usuarios');
        this.loading.set(false);
      }
    });
  }

  cargarCatalogos() {
    this.roleService.listar().subscribe({
      next: (data) => this.roles.set(data),
      error: (err) => console.error(err)
    });

    this.areaService.listar().subscribe({
      next: (data) => this.areas.set(data),
      error: (err) => console.error(err)
    });
  }

  abrirCrear() {
    this.editingId.set(null);
    this.form.reset();
    this.formOpen.set(true);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editingId();
    const raw = this.form.getRawValue();
    const requiereArea = !this.esRolCliente(raw.rolId);

    if (requiereArea && !raw.areaId) {
      this.error.set('El area es obligatoria para este rol');
      return;
    }

    if (id) {
      const payload: UsuarioUpdateRequest = {
        nombre: raw.nombre,
        correo: raw.correo,
        rolId: raw.rolId,
        ...(raw.password ? { password: raw.password } : {})
      };

      if (raw.areaId) {
        payload.areaId = raw.areaId;
      }

      this.userService.actualizar(id, payload).subscribe({
        next: () => {
          this.cerrarFormulario();
          this.cargar();
        },
        error: (err) => {
          console.error(err);
          this.error.set('No se pudo actualizar el usuario');
        }
      });
      return;
    }

    if (!raw.password) {
      this.error.set('La contrasena es obligatoria para crear un usuario');
      return;
    }

    const createPayload: UsuarioCreateRequest = {
      nombre: raw.nombre,
      correo: raw.correo,
      password: raw.password,
      rolId: raw.rolId,
    };

    if (raw.areaId) {
      createPayload.areaId = raw.areaId;
    }

    this.userService.crear(createPayload).subscribe({
      next: () => {
        this.cerrarFormulario();
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo crear el usuario');
      }
    });
  }

  editar(user: Usuario) {
    if (!user.id) {
      return;
    }

    this.error.set('');
    this.editingId.set(user.id);
    this.form.patchValue({
      nombre: user.nombre,
      correo: user.correo,
      password: '',
      rolId: user.rolId ?? '',
      areaId: user.areaId ?? ''
    });
    this.formOpen.set(true);
  }

  esRolCliente(rolId: string) {
    if (!rolId) {
      return false;
    }

    return this.roles().find((rol) => rol.id === rolId)?.nombre?.trim().toLowerCase() === 'cliente';
  }

  cerrarFormulario() {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.error.set('');
    this.form.reset();
  }

  eliminar(user: Usuario) {
    if (!user.id) {
      return;
    }

    const confirmado = confirm(`¿Eliminar el usuario "${user.nombre}"?`);
    if (!confirmado) {
      return;
    }

    this.userService.eliminar(user.id).subscribe({
      next: () => {
        if (this.editingId() === user.id) {
          this.cerrarFormulario();
        }
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo eliminar el usuario');
      }
    });
  }

  nombreRol(rolId?: string) {
    if (!rolId) {
      return '-';
    }
    return this.roles().find((r) => r.id === rolId)?.nombre ?? rolId;
  }

  nombreArea(areaId?: string) {
    if (!areaId) {
      return '-';
    }
    return this.areas().find((a) => a.id === areaId)?.nombre ?? areaId;
  }
}

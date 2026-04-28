import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Area } from '../../core/models/area.model';
import { AreaService } from '../../core/services/area.service';

@Component({
  selector: 'app-areas',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './areas.component.html',
  styleUrl: './areas.component.scss'
})
export class AreasComponent {
  private readonly areaService = inject(AreaService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly areas = signal<Area[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly formOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: ['']
  });

  constructor() {
    this.cargar();
  }

  cargar() {
    this.loading.set(true);
    this.error.set('');
    this.areaService.listar().subscribe({
      next: (data) => {
        this.areas.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar las areas');
        this.loading.set(false);
      }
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

    const payload = this.form.getRawValue() as Area;
    const id = this.editingId();
    const request$ = id
      ? this.areaService.actualizar(id, payload)
      : this.areaService.crear(payload);

    request$.subscribe({
      next: () => {
        this.cerrarFormulario();
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set(id ? 'No se pudo actualizar el area' : 'No se pudo crear el area');
      }
    });
  }

  editar(area: Area) {
    if (!area.id) {
      return;
    }

    this.error.set('');
    this.editingId.set(area.id);
    this.form.patchValue({
      nombre: area.nombre,
      descripcion: area.descripcion ?? ''
    });
    this.formOpen.set(true);
  }

  cerrarFormulario() {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.form.reset();
  }

  eliminar(area: Area) {
    if (!area.id) {
      return;
    }

    const confirmado = confirm(`¿Eliminar el area "${area.nombre}"?`);
    if (!confirmado) {
      return;
    }

    this.areaService.eliminar(area.id).subscribe({
      next: () => {
        if (this.editingId() === area.id) {
          this.cerrarFormulario();
        }
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo eliminar el area');
      }
    });
  }
}

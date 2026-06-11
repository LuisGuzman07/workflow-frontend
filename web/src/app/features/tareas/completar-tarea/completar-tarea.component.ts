import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';

import { FormField, TareaPendiente } from '../../../core/models/tarea.model';
import { DocumentoService } from '../../../core/services/documento.service';
import { TareaFuncionarioService } from '../../../core/services/tarea-funcionario.service';

@Component({
  selector: 'app-completar-tarea',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './completar-tarea.component.html',
  styleUrl: './completar-tarea.component.scss'
})
export class CompletarTareaComponent {
  private readonly tareaService = inject(TareaFuncionarioService);
  private readonly documentoService = inject(DocumentoService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly uploading = signal(false);
  readonly pendientes = signal<TareaPendiente[]>([]);
  readonly pendiente = signal<TareaPendiente | null>(null);
  readonly archivosSeleccionados = signal<Record<string, File | null>>({});

  readonly form = this.fb.group({});

  constructor() {
    this.cargarPendiente();
  }

  terminarTarea(): void {
    const tarea = this.pendiente();
    if (!tarea) {
      return;
    }

    if (this.form.invalid || !this.matricesValidas()) {
      this.form.markAllAsTouched();
      return;
    }

    this.uploading.set(true);
    this.prepararRespuestaConArchivos(tarea)
      .pipe(
        switchMap((respuesta) => this.tareaService.terminarTarea(tarea, respuesta)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.success.set('Tarea completada correctamente.');
          const tareaKey = this.getPendienteKey(tarea);
          const restantes = this.pendientes().filter((item) => this.getPendienteKey(item) !== tareaKey);
          this.pendientes.set(restantes);
          this.seleccionarTarea(restantes[0] ?? null);
        },
        error: () => {
          this.uploading.set(false);
          this.error.set('No se pudo completar la tarea.');
        }
      });
  }

  isInvalid(fieldId: string): boolean {
    const control = this.form.get(fieldId);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  trackByFieldId(_: number, field: FormField): string {
    return field.id;
  }

  trackByPendiente(_: number, pendiente: TareaPendiente): string {
    return this.getPendienteKey(pendiente);
  }

  seleccionarTarea(tarea: TareaPendiente | null): void {
    this.error.set('');
    this.success.set('');
    this.pendiente.set(tarea);
    this.archivosSeleccionados.set({});
    this.armarFormulario(tarea);
  }

  onArchivoSeleccionado(fieldId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length > 0 ? input.files[0] : null;
    this.archivosSeleccionados.update((prev) => ({ ...prev, [fieldId]: file }));
    this.form.get(fieldId)?.setValue(file ? file.name : '');
    this.form.get(fieldId)?.markAsDirty();
  }

  esTareaSeleccionada(tarea: TareaPendiente): boolean {
    const selected = this.pendiente();
    return !!selected && this.getPendienteKey(selected) === this.getPendienteKey(tarea);
  }

  matrixCellValue(fieldId: string, row: string, col: string): string {
    const current = (this.form.get(fieldId)?.value || {}) as Record<string, string>;
    return current[`${row}::${col}`] || '';
  }

  updateMatrixCell(fieldId: string, row: string, col: string, value: string): void {
    const control = this.form.get(fieldId);
    if (!control) return;
    const current = (control.value || {}) as Record<string, string>;
    control.setValue({ ...current, [`${row}::${col}`]: value });
    control.markAsDirty();
  }

  private cargarPendiente(): void {
    this.loading.set(true);
    this.error.set('');

    this.tareaService
      .obtenerTareasPendientes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tareas) => {
          this.pendientes.set(tareas);
          this.seleccionarTarea(tareas[0] ?? null);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar las tareas pendientes.');
          this.loading.set(false);
        }
      });
  }

  private armarFormulario(tarea: TareaPendiente | null): void {
    Object.keys(this.form.controls).forEach((key) => this.form.removeControl(key));

    if (!tarea) {
      return;
    }

    for (const field of tarea.areaForm.fields) {
      const validators = field.required && field.type !== 'matrix' ? [Validators.required] : [];
      const initial = field.type === 'matrix' ? {} : '';
      this.form.addControl(field.id, this.fb.control(initial, validators));
    }
  }

  private matricesValidas(): boolean {
    const tarea = this.pendiente();
    if (!tarea) return true;

    for (const field of tarea.areaForm.fields) {
      if (field.type !== 'matrix' || !field.required) continue;
      const value = (this.form.get(field.id)?.value || {}) as Record<string, string>;
      const hasAny = Object.values(value).some((v) => typeof v === 'string' && v.trim().length > 0);
      if (!hasAny) return false;
    }
    return true;
  }

  private prepararRespuestaConArchivos(tarea: TareaPendiente): Observable<Record<string, unknown>> {
    const respuesta = this.form.getRawValue() as Record<string, unknown>;
    const uploads: Array<Observable<{ fieldId: string; value: unknown }>> = [];
    const selectedFiles = this.archivosSeleccionados();

    for (const field of tarea.areaForm.fields) {
      if (field.type !== 'file') {
        continue;
      }

      const file = selectedFiles[field.id];
        if (!file) {
          if (field.required) {
            return throwError(() => new Error('Falta adjuntar un archivo obligatorio'));
          }
        respuesta[field.id] = null;
        continue;
      }

      uploads.push(
        this.documentoService.subirArchivo(file, tarea.politicaId).pipe(
          map((doc) => ({
            fieldId: field.id,
            value: {
              documentoId: doc.id,
              nombre: doc.nombre,
              tipo: doc.tipo,
              url: doc.url,
              fechaSubida: doc.fechaSubida
            }
          }))
        )
      );
    }

    if (uploads.length === 0) {
      return of(respuesta);
    }

    return forkJoin(uploads).pipe(
      map((results) => {
        const merged = { ...respuesta };
        for (const item of results) {
          merged[item.fieldId] = item.value;
        }
        return merged;
      })
    );
  }

  private getPendienteKey(tarea: TareaPendiente): string {
    return `${tarea.tramiteId || ''}::${tarea.politicaId}::${tarea.areaId}::${tarea.areaForm.laneId || ''}::${tarea.areaForm.formName || ''}`;
  }
}

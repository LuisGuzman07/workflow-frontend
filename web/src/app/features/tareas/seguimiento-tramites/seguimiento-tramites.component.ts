import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';

import { SeguimientoTramite } from '../../../core/models/tarea.model';
import { TareaFuncionarioService } from '../../../core/services/tarea-funcionario.service';

@Component({
  selector: 'app-seguimiento-tramites',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './seguimiento-tramites.component.html',
  styleUrl: './seguimiento-tramites.component.scss'
})
export class SeguimientoTramitesComponent {
  private readonly tareaService = inject(TareaFuncionarioService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly deletingId = signal('');
  readonly items = signal<SeguimientoTramite[]>([]);

  constructor() {
    this.cargar();
  }

  objectEntries(data: Record<string, unknown>): Array<{ key: string; value: unknown }> {
    return Object.entries(data || {}).map(([key, value]) => ({ key, value }));
  }

  fieldLabel(item: SeguimientoTramite, fieldId: string, index: number): string {
    const fields = item.formularioCampos || [];
    const matched = fields.find((f) => String(f['id'] || '') === fieldId);
    const label = matched?.['label'];
    if (typeof label === 'string' && label.trim()) {
      return label;
    }

    // Fallback: cuando los ids tecnicos no coinciden entre respuesta y formulario,
    // usamos el orden de campos del formulario para seguir mostrando labels legibles.
    const byIndex = fields[index]?.['label'];
    if (typeof byIndex === 'string' && byIndex.trim()) {
      return byIndex;
    }

    return `Campo ${index + 1}`;
  }

  isMatrixField(item: SeguimientoTramite, fieldId: string): boolean {
    const fields = item.formularioCampos || [];
    const matched = fields.find((f) => String(f['id'] || '') === fieldId);
    return String(matched?.['type'] || '') === 'matrix';
  }

  matrixRows(item: SeguimientoTramite, fieldId: string): string[] {
    const fields = item.formularioCampos || [];
    const matched = fields.find((f) => String(f['id'] || '') === fieldId);
    const rows = matched?.['matrixRows'];
    return Array.isArray(rows) ? rows.map((r) => String(r)) : [];
  }

  matrixColumns(item: SeguimientoTramite, fieldId: string): string[] {
    const fields = item.formularioCampos || [];
    const matched = fields.find((f) => String(f['id'] || '') === fieldId);
    const cols = matched?.['matrixColumns'];
    return Array.isArray(cols) ? cols.map((c) => String(c)) : [];
  }

  matrixValue(value: unknown, row: string, col: string): string {
    if (!value || typeof value !== 'object') return '';
    const map = value as Record<string, unknown>;
    const raw = map[`${row}::${col}`];
    return raw == null ? '' : String(raw);
  }

  isDocumentoAdjunto(value: unknown): boolean {
    if (!value || typeof value !== 'object') return false;
    const map = value as Record<string, unknown>;
    return typeof map['url'] === 'string' && map['url'].toString().trim().length > 0;
  }

  documentoNombre(value: unknown): string {
    if (!value || typeof value !== 'object') return 'Archivo';
    const map = value as Record<string, unknown>;
    const nombre = map['nombre'];
    return typeof nombre === 'string' && nombre.trim() ? nombre : 'Archivo adjunto';
  }

  documentoUrl(value: unknown): string {
    if (!value || typeof value !== 'object') return '';
    const map = value as Record<string, unknown>;
    const url = map['url'];
    return typeof url === 'string' ? url : '';
  }

  eliminarFormulario(item: SeguimientoTramite): void {
    if (!item.tareaId || this.deletingId()) {
      return;
    }

    const ok = typeof window === 'undefined'
      ? true
      : window.confirm('Se borrara este formulario completado y el funcionario podra rellenarlo nuevamente. Deseas continuar?');
    if (!ok) {
      return;
    }

    this.actionError.set('');
    this.deletingId.set(item.tareaId);
    this.tareaService.eliminarFormularioCompletado(item.tareaId).subscribe({
      next: () => {
        this.items.update((rows) => rows.filter((row) => row.tareaId !== item.tareaId));
        this.deletingId.set('');
      },
      error: () => {
        this.actionError.set('No se pudo borrar el formulario completado.');
        this.deletingId.set('');
      }
    });
  }

  private cargar(): void {
    this.loading.set(true);
    this.error.set('');
    this.actionError.set('');
    this.tareaService.obtenerSeguimientoTramites().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudo cargar el seguimiento de tramites.');
        this.loading.set(false);
      }
    });
  }
}

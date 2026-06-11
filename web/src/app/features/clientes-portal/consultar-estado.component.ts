import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface TramiteEstadoMock {
  codigo: string;
  tipo: string;
  fechaInicio: string;
  estado: string;
  areaActual: string;
  progreso: number; // 1 to 4
  pasos: { nombre: string; fecha: string | null; completado: boolean; responsable: string }[];
}

@Component({
  selector: 'app-consultar-estado',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Seguimiento</span>
          <h2 class="title h3 mb-1">Consultar Estado de Trámites</h2>
          <p class="subtitle mb-0">Consulta en tiempo real la etapa y el progreso actual de tus trámites en curso.</p>
        </div>
      </header>

      <div class="card border-0 shadow-sm rounded-4 bg-white mb-4">
        <div class="card-body p-4">
          <div class="row align-items-center g-3">
            <div class="col-12 col-md-8">
              <div class="input-group">
                <span class="input-group-text bg-light border-end-0 rounded-start-3"><svg width="18" height="18" fill="currentColor" class="text-muted"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg></span>
                <input 
                  [(ngModel)]="searchQuery" 
                  type="text" 
                  class="form-control bg-light border-start-0 py-2 rounded-end-3" 
                  placeholder="Buscar trámite por código o nombre..." 
                />
              </div>
            </div>
            <div class="col-12 col-md-4">
              <select [(ngModel)]="statusFilter" class="form-select rounded-3 py-2">
                <option value="todos">Todos los Estados</option>
                <option value="En curso">En Curso</option>
                <option value="Completado">Completado</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Listado de trámites -->
      <div class="d-flex flex-column gap-4">
        <div 
          *ngFor="let t of filteredTramites()" 
          class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden"
        >
          <div class="card-header bg-light border-0 py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-primary rounded-pill font-monospace py-2 px-3">{{ t.codigo }}</span>
              <h5 class="mb-0 fw-bold text-dark">{{ t.tipo }}</h5>
            </div>
            <div class="d-flex align-items-center gap-3">
              <span class="small text-muted">Iniciado el: <strong>{{ t.fechaInicio }}</strong></span>
              <span 
                class="badge rounded-pill" 
                [class.bg-info-subtle]="t.estado === 'En curso'"
                [class.text-info-emphasis]="t.estado === 'En curso'"
                [class.bg-success-subtle]="t.estado === 'Completado'"
                [class.text-success]="t.estado === 'Completado'"
              >
                {{ t.estado }}
              </span>
            </div>
          </div>

          <div class="card-body p-4">
            <!-- Stepper Timeline -->
            <div class="timeline-stepper mb-4 d-flex justify-content-between position-relative">
              <div class="progress-bar-line position-absolute top-50 start-0 translate-y-middle bg-light-subtle" style="height: 4px; width: 100%; z-index: 1;">
                <div class="progress-fill bg-primary" [style.width.%]="((t.progreso - 1) / 3) * 100" style="height: 100%; transition: width 0.5s ease;"></div>
              </div>
              
              <div 
                *ngFor="let paso of t.pasos; let idx = index" 
                class="step-item d-flex flex-column align-items-center text-center position-relative" 
                style="z-index: 2; width: 20%;"
              >
                <div 
                  class="step-badge rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                  [class.completed]="paso.completado"
                  [class.active]="!paso.completado && idx === t.progreso - 1"
                  [class.pending]="!paso.completado && idx > t.progreso - 1"
                >
                  <svg *ngIf="paso.completado" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                  <span *ngIf="!paso.completado">{{ idx + 1 }}</span>
                </div>
                <div class="step-label mt-2 small fw-bold" [class.text-primary]="paso.completado || idx === t.progreso - 1" [class.text-muted]="idx > t.progreso - 1">
                  {{ paso.nombre }}
                </div>
                <div class="step-sublabel small text-muted limit-lines-1" style="font-size: 0.75rem;">
                  {{ paso.fecha || paso.responsable }}
                </div>
              </div>
            </div>

            <!-- Detalle adicional -->
            <div class="p-3 bg-light rounded-4 d-flex justify-content-between align-items-center">
              <div>
                <span class="small text-muted d-block">Ubicación Actual</span>
                <span class="fw-bold text-dark d-flex align-items-center gap-1">
                  <svg width="16" height="16" fill="currentColor" class="text-primary"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                  Área de {{ t.areaActual }}
                </span>
              </div>
              <button class="btn btn-sm btn-dark rounded-3 px-3">Ver Bitácora Detallada</button>
            </div>
          </div>
        </div>

        <div *ngIf="filteredTramites().length === 0" class="card border-0 shadow-sm rounded-4 bg-white py-5 text-center text-muted">
          <p class="mb-0">No se encontraron trámites que coincidan con la búsqueda.</p>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .portal-container {
      max-width: 1100px;
      margin: 0 auto;
    }
    .portal-hero {
      background: linear-gradient(135deg, #1d2438 0%, #0d1120 100%);
      color: #fff;
      border-radius: 1.25rem;
      padding: 1.5rem 2rem;
      box-shadow: 0 18px 40px rgba(7, 12, 28, 0.15);
    }
    .eyebrow {
      color: #7fb6ff;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-size: 0.78rem;
    }
    .title {
      font-weight: 800;
    }
    .subtitle {
      color: #c7d3f0;
    }
    .timeline-stepper {
      padding: 1rem 0;
    }
    .progress-bar-line {
      top: 24px !important;
      left: 10% !important;
      width: 80% !important;
      background: #e9ecef;
    }
    .step-badge {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      font-size: 0.9rem;
      font-weight: bold;
      transition: all 0.3s ease;
    }
    .step-badge.completed {
      background-color: #198754;
      color: #ffffff;
    }
    .step-badge.active {
      background-color: #0d6efd;
      color: #ffffff;
      transform: scale(1.1);
    }
    .step-badge.pending {
      background-color: #e9ecef;
      color: #6c757d;
      border: 1px solid #ced4da;
    }
    .limit-lines-1 {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `]
})
export class ConsultarEstadoComponent {
  searchQuery = '';
  statusFilter = 'todos';

  readonly tramites = signal<TramiteEstadoMock[]>([
    {
      codigo: 'T-985201',
      tipo: 'Solicitud de Préstamo Hipotecario',
      fechaInicio: '2026-06-05',
      estado: 'En curso',
      areaActual: 'Aprobación',
      progreso: 3,
      pasos: [
        { nombre: 'Recepción', fecha: '2026-06-05 09:30', completado: true, responsable: 'Recepción' },
        { nombre: 'Evaluación', fecha: '2026-06-08 11:20', completado: true, responsable: 'Evaluación' },
        { nombre: 'Aprobación', fecha: null, completado: false, responsable: 'Jefe de Créditos' },
        { nombre: 'Desembolso', fecha: null, completado: false, responsable: 'Caja / Finanzas' }
      ]
    },
    {
      codigo: 'T-472015',
      tipo: 'Apertura de Cuenta Jurídica',
      fechaInicio: '2026-06-02',
      estado: 'Completado',
      areaActual: 'Desembolso',
      progreso: 4,
      pasos: [
        { nombre: 'Recepción', fecha: '2026-06-02 10:15', completado: true, responsable: 'Plataforma' },
        { nombre: 'Evaluación', fecha: '2026-06-03 14:00', completado: true, responsable: 'Legal' },
        { nombre: 'Aprobación', fecha: '2026-06-04 15:45', completado: true, responsable: 'Gerencia' },
        { nombre: 'Finalizado', fecha: '2026-06-05 16:30', completado: true, responsable: 'Plataforma' }
      ]
    }
  ]);

  filteredTramites() {
    return this.tramites().filter((t) => {
      const matchesSearch = t.codigo.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                            t.tipo.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchesFilter = this.statusFilter === 'todos' || t.estado === this.statusFilter;

      return matchesSearch && matchesFilter;
    });
  }
}

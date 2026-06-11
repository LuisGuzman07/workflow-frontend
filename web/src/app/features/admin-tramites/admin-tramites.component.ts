import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TramiteService } from '../../core/services/tramite.service';

@Component({
  selector: 'app-admin-tramites',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="admin-container">
      <header class="admin-hero mb-4">
        <div>
          <span class="eyebrow">Panel de Control</span>
          <h2 class="title h3 mb-1">Gestionar Trámites</h2>
          <p class="subtitle mb-0">Supervisa todos los trámites iniciados en el sistema, consulta sus auditorías y elimina registros para reiniciar flujos.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Listado General de Trámites -->
        <div class="col-12" [class.col-lg-7]="selectedTramite()">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <!-- Filtros -->
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div class="search-input-wrapper flex-grow-1">
                  <div class="input-group">
                    <span class="input-group-text bg-light border-end-0 rounded-start-3">
                      <svg width="18" height="18" fill="currentColor" class="text-muted"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
                    </span>
                    <input 
                      [(ngModel)]="searchQuery" 
                      type="text" 
                      class="form-control bg-light border-start-0 py-2 rounded-end-3" 
                      placeholder="Buscar por código, trámite o cliente..." 
                    />
                  </div>
                </div>
                <div class="filter-select-wrapper">
                  <select [(ngModel)]="statusFilter" class="form-select rounded-3 py-2">
                    <option value="todos">Todos los Estados</option>
                    <option value="en curso">En Curso</option>
                    <option value="completado">Completado</option>
                  </select>
                </div>
              </div>

              <!-- Tabla de Resultados -->
              <div class="table-responsive">
                <table class="table align-middle table-hover mb-0">
                  <thead class="table-light">
                    <tr>
                      <th class="border-0 rounded-start-3">Código</th>
                      <th class="border-0">Política / Trámite</th>
                      <th class="border-0">Cliente</th>
                      <th class="border-0">Fecha Inicio</th>
                      <th class="border-0">Ubicación</th>
                      <th class="border-0">Estado</th>
                      <th class="border-0 rounded-end-3 text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let t of filteredTramites()" [class.table-active]="selectedTramite()?.id === t.id">
                      <td class="font-monospace fw-bold text-primary">{{ t.codigo }}</td>
                      <td>{{ t.politicaNombre }}</td>
                      <td class="fw-medium text-dark">{{ t.clienteNombre }}</td>
                      <td class="small text-muted">{{ t.fechaInicio }}</td>
                      <td class="small fw-semibold text-secondary">
                        <span *ngIf="t.estado === 'Completado'" class="text-success">Finalizado</span>
                        <span *ngIf="t.estado !== 'Completado'">Área de {{ t.areaActual }}</span>
                      </td>
                      <td>
                        <span 
                          class="badge rounded-pill" 
                          [class.bg-info-subtle]="t.estado === 'En curso'"
                          [class.text-info-emphasis]="t.estado === 'En curso'"
                          [class.bg-success-subtle]="t.estado === 'Completado'"
                          [class.text-success]="t.estado === 'Completado'"
                        >
                          {{ t.estado }}
                        </span>
                      </td>
                      <td class="text-end">
                        <div class="d-flex gap-2 justify-content-end">
                          <button 
                            class="btn btn-sm btn-dark rounded-3 px-2" 
                            (click)="verDetalle(t.id)" 
                            title="Ver Auditoría y Documentos"
                          >
                            Ver Detalle
                          </button>
                          <button 
                            class="btn btn-sm btn-outline-danger rounded-3 px-2" 
                            (click)="eliminar(t)" 
                            title="Eliminar Trámite"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                    <tr *ngIf="filteredTramites().length === 0">
                      <td colspan="7" class="text-center py-5 text-muted">
                        No se encontraron trámites registrados.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel de Detalle / Auditoría Lateral -->
        <div *ngIf="selectedTramite()" class="col-12 col-lg-5">
          <div class="card border-0 shadow-sm rounded-4 bg-white audit-panel">
            <div class="card-header bg-dark text-white p-4 border-0 d-flex justify-content-between align-items-center">
              <div>
                <span class="eyebrow text-info">Auditoría del Trámite</span>
                <h5 class="mb-0 fw-bold mt-1 text-white">{{ selectedTramite()?.codigo }}</h5>
              </div>
              <button class="btn-close btn-close-white" (click)="selectedTramite.set(null)"></button>
            </div>

            <div class="card-body p-4 d-flex flex-column gap-4 overflow-auto" style="max-height: 70vh;">
              <!-- Resumen del Solicitante -->
              <div class="p-3 bg-light rounded-4 border-0">
                <h6 class="fw-bold text-dark mb-2">Solicitante</h6>
                <div class="small mb-1"><strong>Nombre:</strong> {{ selectedTramite()?.clienteNombre }}</div>
                <div class="small mb-1"><strong>Correo:</strong> {{ selectedTramite()?.clienteEmail }}</div>
                <div class="small"><strong>Comentarios iniciales:</strong> {{ selectedTramite()?.comentarios || 'Ninguno' }}</div>
              </div>

              <!-- Timeline Stepper -->
              <div>
                <h6 class="fw-bold text-dark mb-3">Flujo de Pasos Realizados</h6>
                <div class="stepper-vertical">
                  <div *ngFor="let paso of selectedTramite()?.pasos; let idx = index" class="stepper-item mb-4 d-flex gap-3 position-relative">
                    <div class="stepper-badge-wrapper d-flex flex-column align-items-center">
                      <div 
                        class="stepper-badge rounded-circle d-flex align-items-center justify-content-center"
                        [class.completed]="paso.completado"
                        [class.active]="!paso.completado && idx === getProgresoActual()"
                        [class.pending]="!paso.completado && idx > getProgresoActual()"
                      >
                        <svg *ngIf="paso.completado" width="12" height="12" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                        <span *ngIf="!paso.completado" style="font-size: 0.72rem;">{{ idx + 1 }}</span>
                      </div>
                      <div class="stepper-line" *ngIf="idx < selectedTramite()!.pasos.length - 1"></div>
                    </div>
                    
                    <div class="stepper-content flex-grow-1">
                      <div class="d-flex justify-content-between align-items-start flex-wrap">
                        <div class="fw-bold text-dark small">{{ paso.nombre }}</div>
                        <span class="small text-muted" style="font-size: 0.7rem;">{{ paso.fecha }}</span>
                      </div>
                      <small class="text-muted d-block" style="font-size: 0.75rem;">Responsable: {{ paso.responsable }}</small>
                      
                      <!-- Respuestas completadas del Formulario -->
                      <div *ngIf="paso.completado && paso.respuestas?.length > 0" class="mt-2 p-2 bg-light rounded-3 border-0">
                        <div *ngFor="let r of paso.respuestas" class="small mb-1">
                          <strong class="text-secondary">{{ r.etiqueta }}:</strong> 
                          <span class="text-dark"> {{ r.valor }}</span>
                        </div>
                      </div>
                      <div *ngIf="!paso.completado" class="mt-1">
                        <span class="badge bg-warning-subtle text-warning-emphasis font-monospace" style="font-size: 0.65rem;">Pendiente de rellenar</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Documentos Adjuntos -->
              <div>
                <h6 class="fw-bold text-dark mb-3">Documentos de Respaldo</h6>
                <div class="d-flex flex-column gap-2">
                  <div *ngFor="let doc of selectedTramite()?.documentos" class="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light border">
                    <div class="d-flex align-items-center gap-2 limit-lines-1">
                      <svg width="18" height="18" fill="currentColor" class="text-muted"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                      <span class="small fw-semibold text-dark">{{ doc.nombre }}</span>
                    </div>
                    <a [href]="doc.url" target="_blank" class="btn btn-sm btn-dark py-1 px-2 rounded-3">Descargar</a>
                  </div>
                  <div *ngIf="selectedTramite()?.documentos?.length === 0" class="text-center py-3 text-muted bg-light rounded-4 small">
                    Ningún archivo subido.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .admin-container {
      max-width: 1300px;
      margin: 0 auto;
    }
    .admin-hero {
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
    .search-input-wrapper {
      min-width: 280px;
    }
    .filter-select-wrapper {
      min-width: 180px;
    }
    .table-hover tbody tr:hover {
      background-color: #f8fbff;
      cursor: pointer;
    }
    .audit-panel {
      position: sticky;
      top: 20px;
    }
    .stepper-vertical {
      position: relative;
      padding-left: 10px;
    }
    .stepper-badge-wrapper {
      position: relative;
    }
    .stepper-badge {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      font-weight: bold;
      transition: all 0.3s ease;
      z-index: 2;
    }
    .stepper-badge.completed {
      background-color: #198754;
      color: #ffffff;
    }
    .stepper-badge.active {
      background-color: #0d6efd;
      color: #ffffff;
      transform: scale(1.1);
    }
    .stepper-badge.pending {
      background-color: #e9ecef;
      color: #6c757d;
      border: 1px solid #ced4da;
    }
    .stepper-line {
      width: 2px;
      background-color: #e9ecef;
      flex-grow: 1;
      margin-top: 4px;
      margin-bottom: 4px;
      z-index: 1;
      min-height: 40px;
    }
    .limit-lines-1 {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `]
})
export class AdminTramitesComponent implements OnInit {
  private readonly tramiteService = inject(TramiteService);

  readonly tramites = signal<any[]>([]);
  readonly selectedTramite = signal<any | null>(null);

  searchQuery = '';
  statusFilter = 'todos';

  ngOnInit() {
    this.cargarTramites();
  }

  cargarTramites() {
    this.tramiteService.obtenerTodosLosTramites().subscribe({
      next: (data) => this.tramites.set(data),
      error: (err) => console.error(err)
    });
  }

  verDetalle(id: string) {
    this.tramiteService.obtenerDetalleTramite(id).subscribe({
      next: (data) => this.selectedTramite.set(data),
      error: (err) => console.error(err)
    });
  }

  getProgresoActual(): number {
    const t = this.selectedTramite();
    if (!t) return 0;
    return t.progreso - 1;
  }

  eliminar(t: any) {
    if (confirm(`¿Estás seguro de que deseas eliminar el trámite "${t.codigo}"? Se eliminarán todas las tareas completadas y archivos relacionados, y el cliente podrá iniciarlo de nuevo.`)) {
      this.tramiteService.eliminarTramite(t.id).subscribe({
        next: () => {
          alert('El trámite fue eliminado exitosamente.');
          if (this.selectedTramite()?.id === t.id) {
            this.selectedTramite.set(null);
          }
          this.cargarTramites();
        },
        error: (err) => {
          console.error(err);
          alert('Hubo un error al intentar eliminar el trámite.');
        }
      });
    }
  }

  filteredTramites() {
    return this.tramites().filter((t) => {
      const matchesSearch = t.codigo.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                            t.politicaNombre.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                            t.clienteNombre.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchesFilter = this.statusFilter === 'todos' || t.estado.toLowerCase() === this.statusFilter.toLowerCase();

      return matchesSearch && matchesFilter;
    });
  }
}

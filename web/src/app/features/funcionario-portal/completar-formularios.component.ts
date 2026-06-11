import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-completar-formularios',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Asistencia IA</span>
          <h2 class="title h3 mb-1">Completar Formularios con IA</h2>
          <p class="subtitle mb-0">Rellena automáticamente los formularios de evaluación de trámites a partir de los documentos presentados.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Listado de Trámites Pendientes de Formulario -->
        <div class="col-12 col-md-5">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Trámites Pendientes de Ficha</h5>
              
              <div class="list-group list-group-flush">
                <button 
                  *ngFor="let t of tramites()" 
                  type="button" 
                  class="list-group-item list-group-item-action border-0 py-3 px-3 rounded-4 mb-2 text-start d-flex justify-content-between align-items-center"
                  [class.active-item]="selectedTramite()?.id === t.id"
                  (click)="selectTramite(t)"
                  style="background: #f8fbff; border: 1px solid #e8edf7 !important;"
                >
                  <div>
                    <div class="fw-bold text-dark small">{{ t.codigo }} &bull; {{ t.cliente }}</div>
                    <small class="text-muted d-block">{{ t.tipoFormulario }}</small>
                  </div>
                  <span class="badge bg-warning text-dark font-monospace" style="font-size: 0.72rem;">{{ t.estado }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Ficha / Formulario a Completar -->
        <div class="col-12 col-md-7">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100 p-4">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="fw-bold text-dark mb-0">Ficha Técnica de Evaluación</h5>
                <button 
                  *ngIf="selectedTramite()"
                  (click)="autocompletar()" 
                  class="btn btn-outline-primary btn-sm rounded-3 px-3 d-flex align-items-center gap-1"
                  [disabled]="loading()"
                >
                  <span *ngIf="loading()" class="spinner-border spinner-border-sm"></span>
                  <svg *ngIf="!loading()" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                  Autofill con Gemini IA
                </button>
              </div>

              <div *ngIf="!selectedTramite()" class="text-center py-5 text-muted bg-light rounded-4 h-100 d-flex flex-column align-items-center justify-content-center">
                <svg width="48" height="48" fill="currentColor" class="text-muted mb-2"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zm-5.04-6.71l-2.75 3.54-1.3-1.54-4 5h12L13.96 12.29z"/></svg>
                <p class="mb-0 small fw-medium">Selecciona un trámite de la izquierda para desplegar el formulario.</p>
              </div>

              <!-- Formulario Dinámico -->
              <form *ngIf="selectedTramite()" [formGroup]="form" (ngSubmit)="guardar()" class="d-flex flex-column gap-3">
                
                <div class="row g-3">
                  <div class="col-12 col-sm-6">
                    <div class="form-group">
                      <label class="form-label small fw-bold text-muted mb-1">Nombre Completo Cliente</label>
                      <input formControlName="nombre" type="text" class="form-control rounded-3" [class.highlight-input]="highlighted()" />
                    </div>
                  </div>
                  <div class="col-12 col-sm-6">
                    <div class="form-group">
                      <label class="form-label small fw-bold text-muted mb-1">CI / NIT</label>
                      <input formControlName="nit" type="text" class="form-control rounded-3" [class.highlight-input]="highlighted()" />
                    </div>
                  </div>
                </div>

                <div class="row g-3">
                  <div class="col-12 col-sm-6">
                    <div class="form-group">
                      <label class="form-label small fw-bold text-muted mb-1">Ingresos Mensuales Declarados (BOB)</label>
                      <input formControlName="ingresos" type="number" class="form-control rounded-3" [class.highlight-input]="highlighted()" />
                    </div>
                  </div>
                  <div class="col-12 col-sm-6">
                    <div class="form-group">
                      <label class="form-label small fw-bold text-muted mb-1">Capacidad de Pago Calculada (BOB)</label>
                      <input formControlName="capacidadPago" type="number" class="form-control rounded-3" [class.highlight-input]="highlighted()" />
                    </div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label small fw-bold text-muted mb-1">Análisis Semántico de Riegos</label>
                  <textarea formControlName="analisis" rows="3" class="form-control rounded-3" [class.highlight-input]="highlighted()"></textarea>
                </div>

                <div class="form-group">
                  <label class="form-label small fw-bold text-muted mb-1">Resolución del Funcionario</label>
                  <select formControlName="resolucion" class="form-select rounded-3">
                    <option value="APROBADO">Aprobado para Siguiente Etapa</option>
                    <option value="OBSERVADO">Observado / Requiere Aclaraciones</option>
                    <option value="RECHAZADO">Rechazado</option>
                  </select>
                </div>

                <button 
                  type="submit" 
                  class="btn btn-primary w-100 rounded-3 py-2 fw-bold mt-3"
                  [disabled]="form.invalid"
                >
                  Guardar y Enviar a Siguiente Etapa
                </button>
              </form>
            </div>
          </div>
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
      background: linear-gradient(135deg, #141a2a 0%, #0c1120 100%);
      color: #fff;
      border-radius: 1.25rem;
      padding: 1.5rem 2rem;
      box-shadow: 0 18px 40px rgba(7, 12, 28, 0.15);
    }
    .eyebrow {
      color: #8ecbff;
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
    .active-item {
      border-color: #0d6efd !important;
      background: #f1f6ff !important;
    }
    .highlight-input {
      border-color: #0d6efd !important;
      background-color: #f1f6ff !important;
      box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.15) !important;
      transition: all 0.3s ease;
    }
  `]
})
export class CompletarFormulariosComponent {
  private readonly fb = new FormBuilder();

  readonly tramites = signal<any[]>([
    { id: 1, codigo: 'T-985201', cliente: 'Juan Perez', tipoFormulario: 'Evaluación de Capacidad de Pago', estado: 'Pendiente' },
    { id: 2, codigo: 'T-472015', cliente: 'Maria Gomez', tipoFormulario: 'Ficha de Constitución Social', estado: 'Pendiente' }
  ]);

  readonly selectedTramite = signal<any | null>(null);
  readonly loading = signal(false);
  readonly highlighted = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    nit: ['', [Validators.required]],
    ingresos: [0, [Validators.required, Validators.min(1)]],
    capacidadPago: [0, [Validators.required, Validators.min(1)]],
    analisis: ['', [Validators.required]],
    resolucion: ['APROBADO', [Validators.required]]
  });

  selectTramite(t: any) {
    this.selectedTramite.set(t);
    this.highlighted.set(false);
    this.form.reset({
      nombre: '',
      nit: '',
      ingresos: 0,
      capacidadPago: 0,
      analisis: '',
      resolucion: 'APROBADO'
    });
  }

  autocompletar() {
    const t = this.selectedTramite();
    if (!t) return;

    this.loading.set(true);

    setTimeout(() => {
      if (t.id === 1) {
        this.form.patchValue({
          nombre: 'JUAN PEREZ FLORES',
          nit: '4891024018',
          ingresos: 7500,
          capacidadPago: 3200,
          analisis: 'El cliente presenta ingresos estables verificados mediante boleta de pago emitida por Telecom Bolivia S.A. No cuenta con deudas activas en la Central de Información de Riesgos. Apto para el crédito.',
          resolucion: 'APROBADO'
        });
      } else {
        this.form.patchValue({
          nombre: 'MARIA GOMEZ SALVATIERRA',
          nit: '1029384019',
          ingresos: 12000,
          capacidadPago: 5400,
          analisis: 'Ficha de constitución comercial validada con el registro de FUNDEMPRESA/SEPREC. Socios sin restricciones legales vigentes.',
          resolucion: 'APROBADO'
        });
      }

      this.highlighted.set(true);
      this.loading.set(false);
    }, 1800);
  }

  guardar() {
    if (this.form.invalid) return;
    alert(`El formulario de evaluación para ${this.selectedTramite()?.cliente} ha sido guardado exitosamente y el trámite avanza a la siguiente etapa.`);
    
    // Remueve de pendientes
    const currentId = this.selectedTramite()?.id;
    this.tramites.update((prev) => prev.filter((item) => item.id !== currentId));
    this.selectedTramite.set(null);
    this.highlighted.set(false);
  }
}

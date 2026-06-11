import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface CampoExtraido {
  campo: string;
  valor: string;
  confianza: number;
}

@Component({
  selector: 'app-extraer-informacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Asistencia IA</span>
          <h2 class="title h3 mb-1">Extraer Información con IA</h2>
          <p class="subtitle mb-0">Utiliza Gemini IA para escanear y estructurar los datos de un documento de respaldo presentado.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Panel de Selección de Documento -->
        <div class="col-12 col-md-5">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Elegir Documento</h5>
              
              <div class="form-group mb-4">
                <label class="form-label small fw-bold text-muted mb-1">Seleccionar archivo cargado por el cliente</label>
                <select [(ngModel)]="selectedDoc" class="form-select rounded-3">
                  <option value="">Seleccione un archivo...</option>
                  <option value="Boleta_Pago_Mayo.pdf">Boleta_Pago_Mayo.pdf (Respaldo)</option>
                  <option value="Cedula_Identidad_Mark.pdf">Cedula_Identidad_Mark.pdf (Identificación)</option>
                </select>
              </div>

              <div *ngIf="selectedDoc" class="p-3 bg-light rounded-4 border mb-4">
                <div class="d-flex align-items-center gap-2 mb-2">
                  <svg width="20" height="20" fill="currentColor" class="text-primary"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                  <strong class="text-dark small">{{ selectedDoc }}</strong>
                </div>
                <small class="text-muted d-block">Tipo: PDF Document</small>
                <small class="text-muted d-block">Tamaño: ~1.2 MB</small>
              </div>

              <button 
                (click)="extraer()" 
                class="btn btn-primary btn-lg w-100 rounded-3 fw-bold shadow-sm"
                [disabled]="!selectedDoc || loading()"
              >
                <span *ngIf="loading()" class="spinner-border spinner-border-sm me-2"></span>
                Escanear con Gemini IA
              </button>
            </div>
          </div>
        </div>

        <!-- Panel de Resultados de Extracción -->
        <div class="col-12 col-md-7">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100 p-4">
            <div class="card-body">
              <h5 class="fw-bold text-dark mb-3">Datos Extraídos</h5>

              <div *ngIf="!campos() && !loading()" class="text-center py-5 text-muted bg-light rounded-4 h-100 d-flex flex-column align-items-center justify-content-center">
                <svg width="48" height="48" fill="currentColor" class="text-muted mb-2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                <p class="mb-0 small fw-medium">Selecciona un documento y presiona "Escanear con Gemini IA" para ver el análisis.</p>
              </div>

              <!-- Loader de Gemini -->
              <div *ngIf="loading()" class="py-5 text-center">
                <div class="spinner-grow text-primary mb-3" role="status"></div>
                <h6 class="fw-bold text-dark">Gemini está analizando la semántica del PDF...</h6>
                <p class="text-muted small">Leyendo sellos, firmas, valores numéricos y nombres.</p>
              </div>

              <!-- Tabla de Campos Extraídos -->
              <div *ngIf="campos()" class="animate-fade-in">
                <div class="table-responsive mb-4">
                  <table class="table table-hover align-middle">
                    <thead>
                      <tr class="table-light-header">
                        <th>Campo</th>
                        <th>Valor Encontrado</th>
                        <th>Confianza IA</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let c of campos()">
                        <td><strong class="text-dark small">{{ c.campo }}</strong></td>
                        <td>
                          <input [(ngModel)]="c.valor" type="text" class="form-control form-control-sm rounded-3 py-1 font-monospace" style="font-size: 0.85rem;" />
                        </td>
                        <td>
                          <span 
                            class="badge" 
                            [class.bg-success-subtle]="c.confianza >= 90"
                            [class.text-success]="c.confianza >= 90"
                            [class.bg-warning-subtle]="c.confianza < 90"
                            [class.text-warning-emphasis]="c.confianza < 90"
                          >
                            {{ c.confianza }}%
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="p-3 bg-light rounded-4 mb-3">
                  <span class="badge bg-secondary mb-1">JSON Estructurado</span>
                  <pre class="mb-0 font-monospace text-dark p-2 bg-white rounded border" style="font-size: 0.75rem; max-height: 120px; overflow-y: auto;">{{ getJSONString() }}</pre>
                </div>

                <button class="btn btn-dark w-100 rounded-3 py-2 fw-bold" (click)="guardarCambios()">
                  Cargar Datos en Formulario de Trámite
                </button>
              </div>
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
    .table-light-header th {
      background: #f8fbff;
      color: #55627d;
      font-size: 0.82rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
  `]
})
export class ExtraerInformacionComponent {
  selectedDoc = '';
  readonly loading = signal(false);
  readonly campos = signal<CampoExtraido[] | null>(null);

  extraer() {
    this.loading.set(true);
    this.campos.set(null);

    setTimeout(() => {
      if (this.selectedDoc === 'Boleta_Pago_Mayo.pdf') {
        this.campos.set([
          { campo: 'Nombre Solicitante', valor: 'JUAN PEREZ FLORES', confianza: 98 },
          { campo: 'Empresa Empleadora', valor: 'TELECOM BOLIVIA S.A.', confianza: 95 },
          { campo: 'Sueldo Líquido Pagable', valor: '7500.00 BOB', confianza: 99 },
          { campo: 'Fecha de Emisión', valor: '2026-05-31', confianza: 92 },
          { campo: 'Mes de Pago', valor: 'Mayo 2026', confianza: 90 }
        ]);
      } else {
        this.campos.set([
          { campo: 'Nombre Completo', valor: 'MARK RIOS CHAVEZ', confianza: 97 },
          { campo: 'Número Documento (CI)', valor: '8910245SC', confianza: 99 },
          { campo: 'Fecha Nacimiento', valor: '1995-10-12', confianza: 94 },
          { campo: 'Nacionalidad', valor: 'Boliviano', confianza: 98 },
          { campo: 'Estado Civil', valor: 'Soltero', confianza: 85 }
        ]);
      }
      this.loading.set(false);
    }, 2000);
  }

  getJSONString(): string {
    const raw = this.campos();
    if (!raw) return '{}';
    const obj: Record<string, string> = {};
    raw.forEach((c) => {
      obj[c.campo] = c.valor;
    });
    return JSON.stringify(obj, null, 2);
  }

  guardarCambios() {
    alert('Los datos estructurados han sido guardados y pre-cargados exitosamente en la ficha del trámite.');
  }
}

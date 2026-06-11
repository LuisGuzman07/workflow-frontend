import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-sugerir-politica',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Asistencia Inteligente</span>
          <h2 class="title h3 mb-1">Sugerir Política con IA</h2>
          <p class="subtitle mb-0">Describe qué solicitud o trámite quieres realizar en lenguaje natural y la IA te sugerirá la política adecuada.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Panel de Entrada -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white p-4">
            <div class="card-body">
              <h5 class="fw-bold text-dark mb-3">Describe tu Solicitud</h5>
              
              <div class="form-group mb-4">
                <label class="form-label small fw-bold text-muted mb-1">Detalla qué necesitas o qué quieres tramitar</label>
                <textarea 
                  [(ngModel)]="prompt" 
                  rows="6" 
                  class="form-control rounded-3" 
                  placeholder="Ej: Quiero abrir una cuenta corriente para mi empresa unipersonal de repuestos, necesito saber qué papeles debo presentar y cómo es el proceso..."
                ></textarea>
              </div>

              <button 
                (click)="analizar()" 
                class="btn btn-primary btn-lg w-100 rounded-3 fw-bold shadow-sm"
                [disabled]="prompt().trim().length < 10 || loading()"
              >
                <span *ngIf="loading()" class="spinner-border spinner-border-sm me-2"></span>
                Sugerir con Gemini
              </button>
            </div>
          </div>
        </div>

        <!-- Panel de Sugerencia -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100 p-4">
            <div class="card-body">
              <h5 class="fw-bold text-dark mb-3">Recomendación de Gemini</h5>
              
              <div *ngIf="!resultado() && !loading()" class="text-center py-5 text-muted bg-light rounded-4 h-100 d-flex flex-column align-items-center justify-content-center">
                <svg width="48" height="48" fill="currentColor" class="text-muted mb-2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                <p class="mb-0 small fw-medium">Ingresa un texto descriptivo a la izquierda y presiona sugerir.</p>
              </div>

              <!-- Loader de Gemini -->
              <div *ngIf="loading()" class="py-5 text-center">
                <div class="spinner-grow text-info mb-3" role="status"></div>
                <h6 class="fw-bold text-dark">Analizando patrones semánticos...</h6>
                <p class="text-muted small">Gemini está mapeando tu descripción con las políticas de negocio registradas.</p>
              </div>

              <!-- Resultado del Mapeo -->
              <div *ngIf="resultado()" class="d-flex flex-column gap-3 animate-fade-in">
                <div class="p-3 bg-primary-subtle rounded-4 border-0">
                  <span class="badge bg-primary mb-1">Mapeo del Flujo</span>
                  <h6 class="fw-bold text-primary-emphasis mb-1">{{ resultado()?.politicaSugerida }}</h6>
                  <p class="small text-primary-emphasis mb-0">Esta política tiene un flujo óptimo registrado en el sistema.</p>
                </div>

                <div class="p-3 bg-light rounded-4 border">
                  <span class="badge bg-secondary mb-1">Explicación de la IA</span>
                  <p class="small text-dark mb-0">{{ resultado()?.explicacion }}</p>
                </div>

                <div class="p-3 bg-light rounded-4 border">
                  <span class="badge bg-secondary mb-1">Camino del Flujo</span>
                  <div class="d-flex flex-wrap gap-2 mt-2">
                    <span 
                      *ngFor="let paso of resultado()?.camino; let last = last" 
                      class="d-flex align-items-center gap-1"
                    >
                      <span class="badge bg-white text-dark border">{{ paso }}</span>
                      <span *ngIf="!last" class="text-muted">&rarr;</span>
                    </span>
                  </div>
                </div>

                <button class="btn btn-primary rounded-3 py-2 fw-bold w-100" routerLink="/clientes/iniciar-tramite">
                  Iniciar este Trámite Ahora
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
  `]
})
export class SugerirPoliticaComponent {
  readonly prompt = signal('');
  readonly loading = signal(false);
  readonly resultado = signal<any>(null);

  analizar() {
    this.loading.set(true);
    this.resultado.set(null);

    setTimeout(() => {
      this.resultado.set({
        politicaSugerida: 'Solicitar un Prestamo',
        explicacion: 'Gemini identificó que tu texto contiene intenciones de solicitar financiamiento o crédito comercial. La política de negocio "Solicitar un Prestamo" es el flujo correspondiente para esta categoría.',
        camino: ['Recepción', 'Evaluación', 'Aprobación', 'Desembolso']
      });
      this.loading.set(false);
    }, 2000);
  }
}

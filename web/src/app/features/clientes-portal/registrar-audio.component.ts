import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-registrar-audio',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Asistencia IA</span>
          <h2 class="title h3 mb-1">Registrar Situación por Audio</h2>
          <p class="subtitle mb-0">Describe tu situación en voz alta y nuestra Inteligencia Artificial te guiará con la política aplicable.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Grabador de Audio -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white text-center p-5">
            <div class="card-body d-flex flex-column align-items-center justify-content-center">
              <h5 class="fw-bold text-dark mb-4">
                {{ isRecording() ? 'Grabando tu voz...' : isProcessing() ? 'Procesando con Gemini...' : 'Listo para Grabar' }}
              </h5>

              <!-- Waveform / Pulse Visualizer -->
              <div class="voice-widget mb-5 position-relative d-flex align-items-center justify-content-center">
                <div class="pulse-ring ring-1" [class.active]="isRecording()"></div>
                <div class="pulse-ring ring-2" [class.active]="isRecording()"></div>
                
                <button 
                  type="button" 
                  class="mic-btn rounded-circle border-0 d-flex align-items-center justify-content-center shadow-lg"
                  [class.recording]="isRecording()"
                  [class.processing]="isProcessing()"
                  (click)="toggleGrabacion()"
                  [disabled]="isProcessing()"
                >
                  <svg *ngIf="!isRecording() && !isProcessing()" width="36" height="36" fill="currentColor" class="text-white"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/></svg>
                  <svg *ngIf="isRecording()" width="36" height="36" fill="currentColor" class="text-white"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  <div *ngIf="isProcessing()" class="spinner-border text-white" style="width: 2.5rem; height: 2.5rem;" role="status"></div>
                </button>
              </div>

              <div *ngIf="isRecording()" class="recording-timer mb-3 small fw-bold text-danger animate-pulse">
                Grabando: {{ formatTime(seconds()) }}
              </div>

              <p class="text-muted small px-3 mb-0">
                {{ isRecording() ? 'Haz clic en el botón para detener la grabación' : isProcessing() ? 'La IA está analizando los conceptos del audio' : 'Haz clic en el micrófono para iniciar la descripción de tu caso' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Resultados del Análisis IA -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100 p-4">
            <div class="card-body">
              <h5 class="fw-bold text-dark mb-3">Análisis de la Asistencia IA</h5>
              
              <div *ngIf="!transcription() && !isProcessing()" class="text-center py-5 text-muted bg-light rounded-4 h-100 d-flex flex-column align-items-center justify-content-center">
                <svg width="48" height="48" fill="currentColor" class="text-muted mb-2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C11.45 12.9 11 13.5 11 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H5c0-3.87 3.13-7 7-7s7 3.13 7 7c0 1.9-1.9 3.8-3.93 5.25z"/></svg>
                <p class="mb-0 small fw-medium">Graba tu situación para ver la transcripción y recomendaciones.</p>
              </div>

              <!-- Loader de procesamiento -->
              <div *ngIf="isProcessing()" class="py-5 text-center">
                <div class="spinner-grow text-primary mb-3" role="status"></div>
                <h6 class="fw-bold text-dark">Gemini está transcribiendo y analizando...</h6>
                <p class="text-muted small">Buscando flujos de trabajo acordes a tu solicitud.</p>
              </div>

              <div *ngIf="transcription()" class="d-flex flex-column gap-3 animate-fade-in">
                <div class="p-3 bg-light rounded-4 border">
                  <span class="badge bg-secondary mb-1">Transcripción de Voz</span>
                  <p class="mb-0 small text-dark italic">"{{ transcription() }}"</p>
                </div>

                <div class="p-3 bg-primary-subtle rounded-4 border-0">
                  <span class="badge bg-primary mb-1">Política Sugerida</span>
                  <h6 class="fw-bold text-primary-emphasis mb-1">{{ suggestedPolicy() }}</h6>
                  <p class="small text-primary-emphasis mb-2">Se detectó una solicitud de financiamiento o préstamos financieros.</p>
                  
                  <div class="small text-muted mb-3">Confiabilidad del análisis: <strong>97%</strong></div>
                  
                  <button class="btn btn-primary btn-sm rounded-3 px-3" routerLink="/clientes/iniciar-tramite">
                    Iniciar este Trámite
                  </button>
                </div>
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
    .mic-btn {
      width: 80px;
      height: 80px;
      background: #dc3545;
      transition: all 0.3s ease;
      z-index: 5;
    }
    .mic-btn.recording {
      background: #000;
      transform: scale(0.9);
    }
    .mic-btn.processing {
      background: #0d6efd;
    }
    .pulse-ring {
      position: absolute;
      width: 100px;
      height: 100px;
      border: 3px solid #dc3545;
      border-radius: 50%;
      opacity: 0;
      z-index: 1;
    }
    .pulse-ring.active {
      animation: pulse 1.5s infinite ease-out;
    }
    .ring-2.active {
      animation-delay: 0.75s;
    }
    @keyframes pulse {
      0% {
        transform: scale(0.8);
        opacity: 0.5;
      }
      100% {
        transform: scale(1.6);
        opacity: 0;
      }
    }
    .animate-pulse {
      animation: textPulse 1s infinite alternate;
    }
    @keyframes textPulse {
      0% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `]
})
export class RegistrarAudioComponent {
  readonly isRecording = signal(false);
  readonly isProcessing = signal(false);
  readonly seconds = signal(0);
  readonly transcription = signal('');
  readonly suggestedPolicy = signal('');
  
  private intervalId: any;

  toggleGrabacion() {
    if (this.isRecording()) {
      this.detenerGrabacion();
    } else {
      this.iniciarGrabacion();
    }
  }

  private iniciarGrabacion() {
    this.isRecording.set(true);
    this.transcription.set('');
    this.suggestedPolicy.set('');
    this.seconds.set(0);
    this.intervalId = setInterval(() => {
      this.seconds.update((s) => s + 1);
    }, 1000);
  }

  private detenerGrabacion() {
    clearInterval(this.intervalId);
    this.isRecording.set(false);
    this.isProcessing.set(true);

    // Simular procesamiento del audio
    setTimeout(() => {
      this.transcription.set('Hola, desearía solicitar información sobre un préstamo de vivienda social para comprar una casa de la zona norte.');
      this.suggestedPolicy.set('Solicitar un Prestamo');
      this.isProcessing.set(false);
    }, 2500);
  }

  formatTime(totalSecs: number): string {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
}

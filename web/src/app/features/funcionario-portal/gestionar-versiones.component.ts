import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface DocumentoVersion {
  nombre: string;
  cliente: string;
  versionActual: string;
  fechaModificacion: string;
  modificadoPor: string;
  historial: { version: string; fecha: string; autor: string; comentario: string }[];
}

@Component({
  selector: 'app-gestionar-versiones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Funcionario Portal</span>
          <h2 class="title h3 mb-1">Gestionar Versiones de Documentos</h2>
          <p class="subtitle mb-0">Controla el historial, cambios y revisiones de la documentación presentada por los clientes.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Lista de documentos con versiones -->
        <div class="col-12 col-md-7">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Documentos del Trámite</h5>
              
              <div class="list-group list-group-flush">
                <div 
                  *ngFor="let doc of documentos()" 
                  class="list-group-item border-0 p-3 rounded-4 mb-3"
                  [class.active-item]="selectedDoc()?.nombre === doc.nombre"
                  (click)="selectDoc(doc)"
                  style="background: #f8fbff; cursor: pointer; border: 1px solid #e8edf7 !important;"
                >
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex align-items-center gap-2">
                      <svg width="24" height="24" fill="currentColor" class="text-primary"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                      <span class="fw-bold text-dark">{{ doc.nombre }}</span>
                    </div>
                    <span class="badge bg-primary rounded-pill">V{{ doc.versionActual }}</span>
                  </div>
                  <div class="d-flex justify-content-between small text-muted">
                    <span>Cliente: <strong>{{ doc.cliente }}</strong></span>
                    <span>Modificado: {{ doc.fechaModificacion }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Detalle de versiones y subir nueva versión -->
        <div class="col-12 col-md-5">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Historial de Revisiones</h5>
              
              <div *ngIf="!selectedDoc()" class="text-center py-5 text-muted bg-light rounded-4">
                <p class="mb-0 small fw-medium">Selecciona un documento de la izquierda para ver su historial de versiones.</p>
              </div>

              <div *ngIf="selectedDoc()" class="d-flex flex-column gap-3">
                <div class="p-3 bg-light rounded-4 border">
                  <h6 class="fw-bold text-dark mb-1">{{ selectedDoc()?.nombre }}</h6>
                  <small class="text-muted d-block mb-2">Responsable actual: <strong>{{ selectedDoc()?.modificadoPor }}</strong></small>
                  
                  <div class="timeline mt-3">
                    <div *ngFor="let h of selectedDoc()?.historial" class="timeline-item pb-3 position-relative ps-3">
                      <div class="timeline-marker position-absolute rounded-circle bg-primary" style="width: 10px; height: 10px; left: 0; top: 6px;"></div>
                      <div class="small fw-bold text-dark">Versión {{ h.version }}</div>
                      <div class="small text-muted" style="font-size: 0.75rem;">{{ h.fecha }} &bull; {{ h.autor }}</div>
                      <p class="mb-0 small text-dark mt-1" style="font-size: 0.82rem;">{{ h.comentario }}</p>
                    </div>
                  </div>
                </div>

                <div class="border-top pt-3">
                  <h6 class="fw-bold text-dark mb-2">Subir Nueva Versión (Revisión)</h6>
                  <div class="form-group mb-2">
                    <label class="form-label small fw-bold text-muted mb-1">Comentario del Cambio</label>
                    <input [(ngModel)]="changeComment" type="text" class="form-control rounded-3" placeholder="Ej: Se corrigió la firma del solicitante..." />
                  </div>
                  
                  <input #fileInput type="file" (change)="onFileSelected($event)" style="display: none;" />
                  
                  <button 
                    (click)="fileInput.click()" 
                    class="btn btn-outline-primary btn-sm w-100 rounded-3 mb-2"
                  >
                    {{ selectedFile() ? selectedFile()?.name : 'Seleccionar Archivo de Versión' }}
                  </button>

                  <button 
                    (click)="subirNuevaVersion()" 
                    class="btn btn-primary w-100 rounded-3 fw-bold"
                    [disabled]="!selectedFile() || !changeComment().trim() || loading()"
                  >
                    <span *ngIf="loading()" class="spinner-border spinner-border-sm me-2"></span>
                    Guardar Nueva Versión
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
    .timeline-item {
      border-left: 2px solid #e9ecef;
    }
    .timeline-item:last-child {
      border-left-color: transparent;
    }
  `]
})
export class GestionarVersionesComponent {
  readonly documentos = signal<DocumentoVersion[]>([
    {
      nombre: 'Boleta_Pago_Mayo.pdf',
      cliente: 'Juan Perez',
      versionActual: '2.0',
      fechaModificacion: '2026-06-10 16:40',
      modificadoPor: 'Recepción',
      historial: [
        { version: '2.0', fecha: '2026-06-10 16:40', autor: 'Recepción', comentario: 'Boleta de pago corregida por el cliente' },
        { version: '1.0', fecha: '2026-06-05 10:20', autor: 'Cliente', comentario: 'Carga inicial del documento' }
      ]
    },
    {
      nombre: 'Cedula_Identidad_Mark.pdf',
      cliente: 'Mark Rios',
      versionActual: '1.0',
      fechaModificacion: '2026-06-10 14:30',
      modificadoPor: 'Cliente',
      historial: [
        { version: '1.0', fecha: '2026-06-10 14:30', autor: 'Cliente', comentario: 'Carga inicial del documento' }
      ]
    }
  ]);

  readonly selectedDoc = signal<DocumentoVersion | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly changeComment = signal('');
  readonly loading = signal(false);

  selectDoc(doc: DocumentoVersion) {
    this.selectedDoc.set(doc);
    this.selectedFile.set(null);
    this.changeComment.set('');
  }

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.selectedFile.set(target.files[0]);
    }
  }

  subirNuevaVersion() {
    const doc = this.selectedDoc();
    const file = this.selectedFile();
    if (!doc || !file) return;

    this.loading.set(true);

    setTimeout(() => {
      const currentVerNum = parseFloat(doc.versionActual);
      const nextVerNum = (currentVerNum + 1.0).toFixed(1);
      
      const nuevoHistorial = [
        {
          version: nextVerNum,
          fecha: new Date().toISOString().replace('T', ' ').substring(0, 16),
          autor: 'Funcionario',
          comentario: this.changeComment()
        },
        ...doc.historial
      ];

      this.documentos.update((prev) => 
        prev.map((d) => 
          d.nombre === doc.nombre 
            ? { ...d, versionActual: nextVerNum, fechaModificacion: nuevoHistorial[0].fecha, modificadoPor: 'Funcionario', historial: nuevoHistorial } 
            : d
        )
      );

      // Refresh selected doc
      const updated = this.documentos().find((d) => d.nombre === doc.nombre);
      if (updated) {
        this.selectedDoc.set(updated);
      }

      this.selectedFile.set(null);
      this.changeComment.set('');
      this.loading.set(false);
    }, 1200);
  }
}

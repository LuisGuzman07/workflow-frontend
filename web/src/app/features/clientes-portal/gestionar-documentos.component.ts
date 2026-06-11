import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface DocumentoMock {
  nombre: string;
  tipo: string;
  fechaCarga: string;
  tamano: string;
  estado: 'Aprobado' | 'Pendiente' | 'Rechazado';
}

@Component({
  selector: 'app-gestionar-documentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Documentación</span>
          <h2 class="title h3 mb-1">Gestionar Documentos</h2>
          <p class="subtitle mb-0">Carga, visualiza y gestiona los archivos de soporte requeridos para tus trámites.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Cargar nuevo documento -->
        <div class="col-12 col-md-4">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Subir Documento</h5>
              
              <div class="form-group mb-3">
                <label class="form-label small fw-bold text-muted mb-1">Tipo de Documento</label>
                <select [(ngModel)]="selectedDocType" class="form-select rounded-3">
                  <option value="Identificación">Cédula de Identidad / NIT</option>
                  <option value="Formulario">Formulario de Solicitud</option>
                  <option value="Respaldo">Respaldo Financiero / Boleta de Pago</option>
                  <option value="Otros">Otros Documentos</option>
                </select>
              </div>

              <div class="form-group mb-3">
                <label class="form-label small fw-bold text-muted mb-1">Nombre del Archivo</label>
                <input [(ngModel)]="customName" type="text" class="form-control rounded-3" placeholder="Ej: CI_Juan_Perez" />
              </div>

              <div 
                class="upload-area p-4 border border-dashed rounded-4 text-center cursor-pointer bg-light mb-3"
                (click)="fileInput.click()"
              >
                <input #fileInput type="file" (change)="onFileSelected($event)" style="display: none;" />
                <svg width="32" height="32" fill="currentColor" class="text-primary mb-2"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg>
                <p class="mb-1 small fw-bold text-dark">{{ selectedFile() ? selectedFile()?.name : 'Seleccionar Archivo' }}</p>
                <p class="mb-0 small text-muted">Formatos PDF, PNG, JPG hasta 10MB</p>
              </div>

              <button 
                (click)="subir()" 
                class="btn btn-primary w-100 rounded-3 fw-bold shadow-sm"
                [disabled]="!selectedFile() || loading()"
              >
                <span *ngIf="loading()" class="spinner-border spinner-border-sm me-2"></span>
                Subir Archivo
              </button>
            </div>
          </div>
        </div>

        <!-- Historial de documentos -->
        <div class="col-12 col-md-8">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Mis Archivos Cargados</h5>
              
              <div class="table-responsive">
                <table class="table table-hover align-middle">
                  <thead>
                    <tr class="table-light-header">
                      <th>Nombre</th>
                      <th>Tipo</th>
                      <th>Fecha de Carga</th>
                      <th>Tamaño</th>
                      <th>Estado</th>
                      <th class="text-end">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let doc of documentos(); let idx = index">
                      <td>
                        <div class="d-flex align-items-center gap-2">
                          <svg width="20" height="20" fill="currentColor" class="text-primary"><path d="M6 2c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6H6zm7 7V3.5L18.5 9H13z"/></svg>
                          <span class="fw-semibold text-dark">{{ doc.nombre }}</span>
                        </div>
                      </td>
                      <td><span class="badge bg-light text-dark border">{{ doc.tipo }}</span></td>
                      <td class="text-muted small">{{ doc.fechaCarga }}</td>
                      <td class="text-muted small">{{ doc.tamano }}</td>
                      <td>
                        <span 
                          class="badge" 
                          [class.bg-success-subtle]="doc.estado === 'Aprobado'"
                          [class.text-success]="doc.estado === 'Aprobado'"
                          [class.bg-warning-subtle]="doc.estado === 'Pendiente'"
                          [class.text-warning-emphasis]="doc.estado === 'Pendiente'"
                          [class.bg-danger-subtle]="doc.estado === 'Rechazado'"
                          [class.text-danger]="doc.estado === 'Rechazado'"
                        >
                          {{ doc.estado }}
                        </span>
                      </td>
                      <td class="text-end">
                        <button class="btn btn-outline-danger btn-sm rounded-3 py-1" (click)="eliminar(idx)">Eliminar</button>
                      </td>
                    </tr>
                    <tr *ngIf="documentos().length === 0">
                      <td colspan="6" class="text-center py-4 text-muted">No has cargado ningún documento.</td>
                    </tr>
                  </tbody>
                </table>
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
    .upload-area {
      border: 2px dashed #cfd9e8 !important;
      transition: all 0.2s ease;
    }
    .upload-area:hover {
      border-color: #0d6efd !important;
      background: #f1f6ff !important;
    }
    .cursor-pointer {
      cursor: pointer;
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
export class GestionarDocumentosComponent {
  readonly documentos = signal<DocumentoMock[]>([
    { nombre: 'Cedula_Identidad_Mark.pdf', tipo: 'Identificación', fechaCarga: '2026-06-10 14:30', tamano: '1.2 MB', estado: 'Aprobado' },
    { nombre: 'Boleta_Pago_Mayo.pdf', tipo: 'Respaldo', fechaCarga: '2026-06-11 08:15', tamano: '850 KB', estado: 'Pendiente' },
    { nombre: 'Formulario_Solicitud_Firmado.pdf', tipo: 'Formulario', fechaCarga: '2026-06-11 08:20', tamano: '2.1 MB', estado: 'Pendiente' }
  ]);

  selectedDocType = 'Identificación';
  customName = '';
  readonly selectedFile = signal<File | null>(null);
  readonly loading = signal(false);

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.selectedFile.set(target.files[0]);
      if (!this.customName) {
        this.customName = target.files[0].name.split('.')[0];
      }
    }
  }

  subir() {
    const file = this.selectedFile();
    if (!file) return;

    this.loading.set(true);

    setTimeout(() => {
      const extension = file.name.split('.').pop() || 'pdf';
      const finalName = `${this.customName || 'documento'}.${extension}`;
      
      const nuevoDoc: DocumentoMock = {
        nombre: finalName,
        tipo: this.selectedDocType,
        fechaCarga: new Date().toISOString().replace('T', ' ').substring(0, 16),
        tamano: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        estado: 'Pendiente'
      };

      this.documentos.update((prev) => [nuevoDoc, ...prev]);
      
      // Reset
      this.selectedFile.set(null);
      this.customName = '';
      this.loading.set(false);
    }, 1200);
  }

  eliminar(idx: number) {
    if (confirm('¿Estás seguro de eliminar este documento de respaldo?')) {
      this.documentos.update((prev) => prev.filter((_, i) => i !== idx));
    }
  }
}

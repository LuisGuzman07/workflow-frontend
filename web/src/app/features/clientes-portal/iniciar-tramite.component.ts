import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';
import { PoliticaNegocio } from '../../core/models/politica-negocio.model';
import { AuthService } from '../../core/services/auth.service';
import { TramiteService } from '../../core/services/tramite.service';
import { DocumentoService } from '../../core/services/documento.service';
import { forkJoin } from 'rxjs';


@Component({
  selector: 'app-iniciar-tramite',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Trámites en línea</span>
          <h2 class="title h3 mb-1">Iniciar Trámite</h2>
          <p class="subtitle mb-0">Selecciona una política de negocio para iniciar tu solicitud formal en el sistema.</p>
        </div>
      </header>

      <div *ngIf="successMessage()" class="alert alert-success d-flex align-items-center justify-content-between p-3 border-0 rounded-4 shadow-sm mb-4">
        <div class="d-flex align-items-center gap-2">
          <svg width="24" height="24" fill="currentColor" class="text-success"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          <div>
            <strong>¡Trámite Iniciado con éxito!</strong> 
            <div>{{ successMessage() }}</div>
          </div>
        </div>
        <button class="btn-close" (click)="successMessage.set('')"></button>
      </div>

      <div class="row g-4">
        <!-- Selector de políticas -->
        <div class="col-12 col-md-5">
          <div class="card border-0 shadow-sm rounded-4 h-100 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">1. Selecciona el Tipo de Trámite</h5>
              <div class="list-group list-group-flush policy-list">
                <button 
                  *ngFor="let p of politicas()" 
                  type="button" 
                  class="list-group-item list-group-item-action border-0 py-3 px-3 rounded-3 mb-2 text-start d-flex justify-content-between align-items-center"
                  [class.active]="selectedPolicy()?.id === p.id"
                  (click)="selectPolicy(p)"
                >
                  <div>
                    <div class="fw-semibold font-base">{{ p.nombre }}</div>
                    <small class="text-muted d-block limit-lines-1">{{ p.descripcion || 'Sin descripción' }}</small>
                  </div>
                  <svg width="18" height="18" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                </button>
                <div *ngIf="politicas().length === 0" class="text-center py-5 text-muted">
                  No hay políticas de negocio activas para iniciar trámites.
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Formulario del trámite -->
        <div class="col-12 col-md-7">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">2. Completa los Requisitos</h5>
              
              <div *ngIf="!selectedPolicy()" class="text-center py-5 text-muted bg-light rounded-4">
                <svg width="48" height="48" fill="currentColor" class="text-muted mb-2"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zm-5.04-6.71l-2.75 3.54-1.3-1.54-4 5h12L13.96 12.29z"/></svg>
                <p class="mb-0 small fw-medium">Elige un tipo de trámite a la izquierda para continuar.</p>
              </div>

              <form *ngIf="selectedPolicy()" [formGroup]="form" (ngSubmit)="onSubmit()" class="d-flex flex-column gap-3">
                <div class="p-3 bg-light rounded-4 border-0 mb-2">
                  <span class="badge bg-primary mb-1">Detalles del Proceso</span>
                  <h6 class="fw-bold text-dark mb-1">{{ selectedPolicy()?.nombre }}</h6>
                  <p class="small text-muted mb-0">{{ selectedPolicy()?.descripcion }}</p>
                </div>

                <div class="form-group">
                  <label class="form-label small fw-bold text-muted mb-1">Descripción de la Solicitud</label>
                  <textarea 
                    formControlName="comentarios" 
                    rows="3" 
                    class="form-control rounded-3" 
                    placeholder="Describe detalladamente el motivo de tu solicitud o trámite..."
                  ></textarea>
                  <div *ngIf="form.get('comentarios')?.touched && form.get('comentarios')?.invalid" class="text-danger small mt-1">
                    Describe detalladamente tu solicitud.
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label small fw-bold text-muted mb-1">Cargar Documentación de Respaldo</label>
                  <div 
                    class="upload-area p-4 border border-dashed rounded-4 text-center cursor-pointer bg-light"
                    (click)="fileInput.click()"
                  >
                    <input #fileInput type="file" (change)="onFileSelected($event)" style="display: none;" multiple />
                    <svg width="32" height="32" fill="currentColor" class="text-primary mb-2"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM19 18H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C8.08 7.14 9.94 6 12 6c2.62 0 4.88 1.86 5.39 4.43l.3 1.5 1.53.11c1.56.1 2.78 1.41 2.78 2.96 0 1.65-1.35 3-3 3zm-5.5-8h-3v3H8l4 4 4-4h-2.5z"/></svg>
                    <p class="mb-1 small fw-bold text-dark">Haz clic para cargar archivos</p>
                    <p class="mb-0 small text-muted">Formatos PDF, PNG, JPG hasta 10MB</p>
                  </div>

                  <div *ngIf="files().length > 0" class="mt-3">
                    <label class="form-label small fw-bold text-muted mb-2">Archivos Cargados</label>
                    <div class="d-flex flex-column gap-2">
                      <div *ngFor="let file of files(); let i = index" class="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light border">
                        <div class="d-flex align-items-center gap-2 limit-lines-1">
                          <svg width="18" height="18" fill="currentColor" class="text-muted"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                          <span class="small fw-semibold text-dark">{{ file.name }}</span>
                          <span class="small text-muted">({{ (file.size / 1024).toFixed(1) }} KB)</span>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-danger py-1" (click)="removeFile(i)">Eliminar</button>
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  type="submit" 
                  class="btn btn-primary btn-lg rounded-3 mt-3 w-100 fw-bold shadow-sm"
                  [disabled]="form.invalid || loading()"
                >
                  <span *ngIf="loading()" class="spinner-border spinner-border-sm me-2"></span>
                  Iniciar Solicitud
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
    .policy-list {
      max-height: 400px;
      overflow-y: auto;
    }
    .list-group-item {
      background: #f8fbff;
      border: 1px solid #e8edf7;
      color: #49566f;
      transition: all 0.2s ease-in-out;
    }
    .list-group-item:hover {
      background: #f1f6ff;
      transform: translateY(-2px);
    }
    .list-group-item.active {
      background: #0d6efd;
      color: #ffffff;
      border-color: #0d6efd;
    }
    .list-group-item.active small {
      color: rgba(255, 255, 255, 0.8) !important;
    }
    .list-group-item.active svg {
      color: #ffffff;
    }
    .limit-lines-1 {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
  `]
})
export class IniciarTramiteComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly tramiteService = inject(TramiteService);
  private readonly documentoService = inject(DocumentoService);
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly fb = inject(FormBuilder);

  readonly politicas = signal<PoliticaNegocio[]>([]);
  readonly selectedPolicy = signal<PoliticaNegocio | null>(null);
  readonly loading = signal(false);
  readonly successMessage = signal('');
  readonly files = signal<File[]>([]);

  readonly form = this.fb.group({
    comentarios: ['', [Validators.required, Validators.minLength(10)]]
  });

  ngOnInit() {
    this.cargarPoliticas();
  }

  cargarPoliticas() {
    this.politicaService.listar().subscribe({
      next: (data) => this.politicas.set(data),
      error: (err) => console.error(err)
    });
  }

  selectPolicy(p: PoliticaNegocio) {
    this.selectedPolicy.set(p);
    this.form.reset();
    this.files.set([]);
    this.successMessage.set('');
  }

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files) {
      const selectedList = Array.from(target.files);
      this.files.update((prev) => [...prev, ...selectedList]);
    }
  }

  removeFile(index: number) {
    this.files.update((prev) => prev.filter((_, i) => i !== index));
  }

  onSubmit() {
    if (this.form.invalid) {
      return;
    }

    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.id) {
      alert('Error: Usuario no autenticado.');
      return;
    }

    const policy = this.selectedPolicy();
    if (!policy?.id) {
      return;
    }

    this.loading.set(true);

    this.tramiteService.iniciarTramite({
      usuarioId: usuario.id,
      politicaId: policy.id,
      comentarios: this.form.value.comentarios ?? ''
    }).subscribe({
      next: (tramite) => {
        const fileList = this.files();
        if (fileList.length > 0) {
          const uploads = fileList.map(file => this.documentoService.subirArchivo(file, tramite.id));
          forkJoin(uploads).subscribe({
            next: () => {
              this.successMessage.set(`Tu trámite para "${policy.nombre}" ha sido registrado exitosamente con todos los archivos adjuntos. Código de trámite: ${tramite.codigo}.`);
              this.selectedPolicy.set(null);
              this.files.set([]);
              this.form.reset();
              this.loading.set(false);
            },
            error: (err) => {
              console.error(err);
              this.successMessage.set(`Tu trámite para "${policy.nombre}" ha sido registrado. Código: ${tramite.codigo}. Sin embargo, hubo un error al cargar algunos archivos.`);
              this.selectedPolicy.set(null);
              this.files.set([]);
              this.form.reset();
              this.loading.set(false);
            }
          });
        } else {
          this.successMessage.set(`Tu trámite para "${policy.nombre}" ha sido registrado exitosamente. Código de trámite: ${tramite.codigo}.`);
          this.selectedPolicy.set(null);
          this.form.reset();
          this.loading.set(false);
        }
      },
      error: (err) => {
        console.error(err);
        alert('Hubo un error al registrar el trámite. Por favor, intenta de nuevo.');
        this.loading.set(false);
      }
    });
  }

}

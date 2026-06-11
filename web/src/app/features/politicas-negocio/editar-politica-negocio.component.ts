import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Area } from '../../core/models/area.model';
import {
  PoliticaColaboradoresResponse,
  PoliticaNegocio,
  PoliticaNegocioUpdateRequest
} from '../../core/models/politica-negocio.model';
import { Usuario } from '../../core/models/user.model';
import { AreaService } from '../../core/services/area.service';
import { AuthService } from '../../core/services/auth.service';
import {
  PoliticaColaboracionSocketService,
  PoliticaSocketMessage
} from '../../core/services/politica-colaboracion-socket.service';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';
import { DiagramComponent } from '../../shared/components/swimlane-diagram/diagram.component';
import { DiagramLane, DiagramNode, SwimlaneDiagramState } from '../../shared/components/swimlane-diagram/swimlane-diagram.model';

type FormFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio' | 'checkbox' | 'file' | 'email' | 'phone' | 'matrix';

interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  matrixRows?: string[];
  matrixColumns?: string[];
}

interface AreaForm {
  laneId: string;
  laneTitle: string;
  formName: string;
  fields: FormField[];
}

@Component({
  selector: 'app-editar-politica-negocio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DiagramComponent],
  template: `
    <section class="page-shell">
      <header class="page-hero">
        <div>
          <p class="eyebrow mb-1">Gestion base</p>
          <h3 class="title mb-1">Editar Politica de Negocio</h3>
          <p class="subtitle mb-0">Modifica la politica de negocio y su flujo de actividades.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-outline-light btn-sm" type="button" (click)="abrirModalColaboradores()">
            Colaboradores
          </button>
          <button class="btn btn-info btn-sm text-white" type="button" (click)="cancelar()">Volver</button>
        </div>
      </header>

      <div class="policy-workspace mt-4">
        @if (error()) {
          <div class="alert alert-danger alert-dismissible fade show" role="alert">
            {{ error() }}
            <button type="button" class="btn-close" (click)="error.set('')"></button>
          </div>
        }

        @if (infoMessage()) {
          <div class="alert alert-info alert-dismissible fade show" role="alert">
            {{ infoMessage() }}
            <button type="button" class="btn-close" (click)="infoMessage.set('')"></button>
          </div>
        }

        @if (loading()) {
          <div class="text-center py-5">
            <div class="spinner-border" role="status">
              <span class="visually-hidden">Cargando...</span>
            </div>
          </div>
        } @else {
          <div class="row mb-4">
            <div class="col-12">
              <form [formGroup]="form" class="card policy-card">
                <div class="workspace-actions mb-3">
                  <div class="presence-badges">
                    @for (online of onlineUsers(); track online.id) {
                      <span class="presence-pill">{{ online.nombre }}</span>
                    }
                  </div>
                </div>

                <div class="mb-3">
                  <label for="nombre" class="form-label">Nombre de la Politica</label>
                  <input
                    type="text"
                    class="form-control"
                    id="nombre"
                    formControlName="nombre"
                    placeholder="Ej: Aprobacion de Compras"
                  >
                  @if (form.get('nombre')?.invalid && form.get('nombre')?.touched) {
                    <div class="text-danger small mt-1">El nombre es obligatorio</div>
                  }
                </div>

                <div class="mb-3">
                  <label for="descripcion" class="form-label">Descripcion</label>
                  <textarea
                    class="form-control"
                    id="descripcion"
                    formControlName="descripcion"
                    rows="3"
                    placeholder="Describe el proposito y alcance de esta politica"
                  ></textarea>
                </div>

                <div class="mb-4">
                  <label class="form-label d-block mb-3">Diseña el Flujo de Actividades</label>
                  <app-swimlane-diagram
                    [areas]="areas()"
                    [diagramTitle]="form.controls.nombre.value || 'Politica de negocio'"
                    [presetLanes]="presetLanes()"
                    [presetDiagram]="presetDiagram()"
                    (diagramChanged)="onDiagramChanged($event)"
                  ></app-swimlane-diagram>
                </div>

                @if (lanes().length > 0) {
                  <div class="mb-4 form-builder-wrap">
                    <div class="builder-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <div>
                        <h4>Definir formularios por nodo</h4>
                        <small>Puedes configurar formularios para cada actividad o decisión del flujo.</small>
                      </div>
                      <button type="button" class="btn btn-primary btn-sm text-white" (click)="generarTodosLosFormulariosConIa()" [disabled]="formGenerating() || saving()">
                        @if (formGenerating()) {
                          <span class="spinner-border spinner-border-sm me-1"></span>
                        }
                        Generar todos con IA
                      </button>
                    </div>

                    <div class="lane-tabs">
                      @for (node of getEligibleNodes(); track node.id) {
                        <button
                          type="button"
                          class="lane-tab"
                          [class.active]="activeLaneId() === node.id"
                          (click)="activeLaneId.set(node.id)"
                        >
                          {{ getNodeLaneTitle(node) }}: {{ node.label || node.type }}
                        </button>
                      }
                    </div>

                    @if (activeAreaForm(); as af) {
                      <div class="builder-grid">
                        <aside class="panel panel-left">
                          <h5>Elementos de formulario</h5>
                          @for (ft of fieldTypes; track ft.type) {
                            <button type="button" class="field-btn" (click)="addField(ft.type)">{{ ft.label }}</button>
                          }
                        </aside>

                        <section class="panel panel-center">
                          <div class="mb-2">
                            <label class="form-label">Nombre del formulario</label>
                            <div class="input-group">
                              <input class="form-control" [value]="af.formName" (input)="updateFormName($any($event.target).value)">
                              <button class="btn btn-outline-primary" type="button" (click)="generarFormularioConIa()" [disabled]="formGenerating() || saving()">
                                @if (formGenerating()) {
                                  <span class="spinner-border spinner-border-sm me-1"></span>
                                }
                                Generar con IA
                              </button>
                            </div>
                          </div>

                          <div class="field-list">
                            @if (af.fields.length === 0) {
                              <div class="empty-fields">Agrega campos para {{ af.laneTitle }}</div>
                            }

                            @for (field of af.fields; track field.id) {
                              <div class="field-row" [class.selected]="selectedFieldId() === field.id" (click)="selectField(field.id)">
                                <div>
                                  <strong>{{ field.label }}</strong>
                                  <small>{{ field.type }}</small>
                                </div>
                                <button type="button" class="remove-btn" (click)="removeField(field.id, $event)">Quitar</button>
                              </div>
                            }
                          </div>
                        </section>

                        <aside class="panel panel-right">
                          <h5>Propiedades del campo</h5>
                          @if (selectedField(); as sf) {
                            <div class="mb-2">
                              <label class="form-label">Etiqueta</label>
                              <input class="form-control" [value]="sf.label" (input)="updateField('label', $any($event.target).value)">
                            </div>
                            <div class="mb-2">
                              <label class="form-label">Placeholder</label>
                              <input class="form-control" [value]="sf.placeholder || ''" (input)="updateField('placeholder', $any($event.target).value)">
                            </div>
                            <div class="mb-2" *ngIf="sf.type === 'select' || sf.type === 'radio' || sf.type === 'checkbox'">
                              <label class="form-label">Opciones (separadas por coma)</label>
                              <input class="form-control" [value]="(sf.options || []).join(', ')" (input)="updateFieldOptions($any($event.target).value)">
                            </div>
                            <div class="mb-2" *ngIf="sf.type === 'matrix'">
                              <label class="form-label">Filas (separadas por coma)</label>
                              <input class="form-control" [value]="(sf.matrixRows || []).join(', ')" (input)="updateMatrixRows($any($event.target).value)">
                            </div>
                            <div class="mb-2" *ngIf="sf.type === 'matrix'">
                              <label class="form-label">Columnas (separadas por coma)</label>
                              <input class="form-control" [value]="(sf.matrixColumns || []).join(', ')" (input)="updateMatrixColumns($any($event.target).value)">
                            </div>
                            <div class="form-check">
                              <input id="requiredField" class="form-check-input" type="checkbox" [checked]="sf.required" (change)="updateField('required', $any($event.target).checked)">
                              <label class="form-check-label" for="requiredField">Campo obligatorio</label>
                            </div>
                          } @else {
                            <div class="empty-fields">Selecciona un campo para editar sus propiedades</div>
                          }
                        </aside>
                      </div>
                    }
                  </div>
                }

                <div class="d-flex gap-2 justify-content-end">
                  <button type="button" class="btn btn-secondary" (click)="cancelar()" [disabled]="saving()">
                    Cancelar
                  </button>
                  <button type="button" class="btn btn-danger" (click)="eliminar()" [disabled]="saving() || !canManageCollaborators()">
                    Eliminar
                  </button>
                  <button type="button" class="btn btn-primary" (click)="guardar()" [disabled]="form.invalid || saving() || !canEditPolicy()">
                    @if (saving()) {
                      <span class="spinner-border spinner-border-sm me-2"></span>
                    }
                    Actualizar Politica
                  </button>
                </div>
              </form>
            </div>
          </div>
        }
      </div>

      @if (collaboratorsModalOpen()) {
        <div class="modal-backdrop-soft" (click)="cerrarModalColaboradores()"></div>
        <section class="collaboration-modal" aria-modal="true" role="dialog">
          <div class="collaboration-card">
            <div class="section-header">
              <div>
                <h4>Colaboradores</h4>
                <small>Autoriza a otros administradores para editar esta politica al mismo tiempo.</small>
              </div>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="cerrarModalColaboradores()"></button>
            </div>

            <div class="owner-line">
              <strong>Propietario:</strong>
              <span>{{ ownerLabel() }}</span>
            </div>

            <div class="collaboration-grid">
              <div class="collaboration-panel">
                <div class="panel-title">Autorizados</div>
                @if (colaboradores().length === 0) {
                  <div class="empty-fields">Todavia no hay colaboradores autorizados.</div>
                } @else {
                  <div class="collaborator-list">
                    @for (colaborador of colaboradores(); track colaborador.id) {
                      <div class="collaborator-row">
                        <div>
                          <strong>{{ colaborador.nombre }}</strong>
                          <small>{{ colaborador.correo }}</small>
                        </div>
                        <button
                          type="button"
                          class="btn btn-outline-danger btn-sm"
                          (click)="quitarColaborador(colaborador)"
                          [disabled]="saving() || !canManageCollaborators()"
                        >
                          Quitar
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>

              <div class="collaboration-panel">
                <div class="panel-title">Buscar administradores</div>
                <input
                  class="form-control mb-2"
                  type="text"
                  placeholder="Buscar por nombre o correo"
                  [value]="collaboratorSearch()"
                  (input)="onCollaboratorSearch($any($event.target).value)"
                  [disabled]="!canManageCollaborators()"
                >

                @if (!canManageCollaborators()) {
                  <div class="empty-fields">Solo el creador de la politica puede gestionar colaboradores.</div>
                } @else if (availableAdmins().length === 0) {
                  <div class="empty-fields">No hay administradores disponibles con ese criterio.</div>
                } @else {
                  <div class="collaborator-list">
                    @for (admin of availableAdmins(); track admin.id) {
                      <div class="collaborator-row">
                        <div>
                          <strong>{{ admin.nombre }}</strong>
                          <small>{{ admin.correo }}</small>
                        </div>
                        <button
                          type="button"
                          class="btn btn-outline-primary btn-sm"
                          (click)="agregarColaborador(admin)"
                          [disabled]="saving() || !canManageCollaborators()"
                        >
                          Agregar
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        </section>
      }
    </section>
  `,
  styles: [`
    .page-shell { padding: 0.25rem 0 1rem; }
    .page-hero { background: linear-gradient(135deg, #1d2438 0%, #0d1120 100%); color: #fff; border-radius: 1.25rem; padding: 1.25rem 1.35rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; box-shadow: 0 18px 40px rgba(7, 12, 28, 0.18); }
    .eyebrow { color: #7fb6ff; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; font-size: 0.78rem; }
    .title { font-weight: 800; letter-spacing: -0.02em; }
    .subtitle { color: #c7d3f0; }
    .hero-actions { display: flex; align-items: center; gap: 0.75rem; }
    .policy-workspace { width: 100%; }
    .policy-card { border: 1px solid #dee2e6; padding: 1rem; }
    .card { border: 1px solid #dee2e6; }
    .workspace-actions { display: flex; justify-content: flex-end; align-items: center; gap: 0.75rem; }
    .presence-badges { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    .presence-pill { background: #e8f5e9; color: #1b5e20; border: 1px solid #b7dfbb; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 700; }
    .form-builder-wrap { border: 1px solid #d8dee6; border-radius: 8px; padding: 12px; background: #fbfcfe; }
    .builder-header h4 { margin: 0; font-size: 18px; }
    .builder-header small { color: #5f6b7a; }
    .lane-tabs { display: flex; gap: 8px; margin: 10px 0 12px; flex-wrap: wrap; }
    .lane-tab { border: 1px solid #c5d1e0; background: #fff; border-radius: 6px; padding: 6px 10px; }
    .lane-tab.active { border-color: #2563eb; color: #1d4ed8; font-weight: 600; }
    .builder-grid { display: grid; grid-template-columns: 220px 1fr 280px; gap: 10px; min-height: 360px; }
    .panel { background: #fff; border: 1px solid #dee4ec; border-radius: 8px; padding: 10px; }
    .panel h5 { margin: 0 0 8px; font-size: 14px; }
    .field-btn { width: 100%; margin-bottom: 6px; text-align: left; border: 1px solid #d0d9e4; background: #f8fbff; border-radius: 6px; padding: 6px 8px; }
    .field-list { display: grid; gap: 6px; }
    .field-row { border: 1px solid #d7e0ea; border-radius: 6px; padding: 8px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
    .field-row.selected { border-color: #2563eb; background: #eef4ff; }
    .field-row small, .collaborator-row small { display: block; color: #6b7280; }
    .remove-btn { border: 0; background: #fee2e2; color: #b91c1c; border-radius: 4px; padding: 4px 8px; }
    .empty-fields { color: #6b7280; font-size: 13px; padding: 10px; border: 1px dashed #cdd6e2; border-radius: 6px; }
    .modal-backdrop-soft { position: fixed; inset: 0; background: rgba(12, 18, 32, 0.42); z-index: 1040; }
    .collaboration-modal { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; z-index: 1050; }
    .collaboration-card { width: min(980px, 100%); max-height: calc(100vh - 48px); overflow: auto; border: 1px solid #d8dee6; border-radius: 14px; padding: 16px; background: #fbfcfe; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24); }
    .section-header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; margin-bottom: 10px; }
    .section-header h4 { margin: 0; font-size: 18px; }
    .section-header small { color: #5f6b7a; }
    .owner-line { margin-bottom: 12px; color: #435269; }
    .collaboration-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .collaboration-panel { border: 1px solid #dde5ef; border-radius: 8px; background: #fff; padding: 10px; min-height: 180px; }
    .panel-title { font-size: 14px; font-weight: 800; color: #253044; margin-bottom: 8px; }
    .collaborator-list { display: grid; gap: 8px; }
    .collaborator-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; border: 1px solid #e3e9f2; border-radius: 8px; padding: 8px 10px; }
    @media (max-width: 992px) {
      .hero-actions, .workspace-actions { flex-wrap: wrap; justify-content: flex-start; }
      .collaboration-grid, .builder-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class EditarPoliticaNegocioComponent implements OnInit, OnDestroy {
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly areaService = inject(AreaService);
  private readonly authService = inject(AuthService);
  private readonly socketService = inject(PoliticaColaboracionSocketService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly areas = signal<Area[]>([]);
  readonly error = signal('');
  readonly infoMessage = signal('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly diagramaRaw = signal('');
  readonly lanes = signal<DiagramLane[]>([]);
  readonly nodes = signal<DiagramNode[]>([]);
  readonly politica = signal<PoliticaNegocio | null>(null);
  readonly colaboradores = signal<Usuario[]>([]);
  readonly availableAdmins = signal<Usuario[]>([]);
  readonly onlineUsers = signal<Usuario[]>([]);
  readonly collaboratorSearch = signal('');
  readonly collaboratorsModalOpen = signal(false);
  readonly areaForms = signal<Record<string, AreaForm>>({});
  readonly activeLaneId = signal<string>('');
  readonly formGenerating = signal(false);

  getEligibleNodes(): DiagramNode[] {
    return this.nodes().filter(n => n.type !== 'start' && n.type !== 'end');
  }

  getNodeLaneTitle(node: DiagramNode): string {
    const lane = this.lanes().find(l => l.id === node.laneId);
    return lane ? lane.title : 'Sin área';
  }
  readonly selectedFieldId = signal<string>('');

  private readonly currentUser = computed(() => this.authService.getUsuarioActual());
  private politicaId = signal('');
  private fieldCounter = 0;
  private socketSubscription?: Subscription;
  private suppressRealtimeBroadcast = false;
  private pendingDiagramBroadcast?: ReturnType<typeof setTimeout>;

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: ['']
  });

  readonly canManageCollaborators = computed(() =>
    !!this.currentUser()?.id && this.currentUser()?.id === this.politica()?.creadorUsuarioId
  );

  readonly canEditPolicy = computed(() => {
    const currentUserId = this.currentUser()?.id;
    const politica = this.politica();
    if (!currentUserId || !politica) return false;
    return politica.creadorUsuarioId === currentUserId
      || (politica.colaboradoresUsuarioIds || []).includes(currentUserId);
  });

  readonly ownerLabel = computed(() => {
    const ownerId = this.politica()?.creadorUsuarioId;
    const currentUser = this.currentUser();
    if (ownerId && currentUser?.id === ownerId) {
      return `${currentUser.nombre} (tu)`;
    }
    return ownerId || 'Sin propietario';
  });

  readonly fieldTypes: Array<{ type: FormFieldType; label: string }> = [
    { type: 'text', label: 'Texto corto' },
    { type: 'textarea', label: 'Texto largo' },
    { type: 'number', label: 'Numero' },
    { type: 'date', label: 'Fecha' },
    { type: 'select', label: 'Select / Dropdown' },
    { type: 'radio', label: 'Radio' },
    { type: 'checkbox', label: 'Checkbox' },
    { type: 'file', label: 'Archivo' },
    { type: 'email', label: 'Correo' },
    { type: 'phone', label: 'Telefono' },
    { type: 'matrix', label: 'Matriz (filas/columnas)' }
  ];

  readonly activeAreaForm = computed(() => {
    const id = this.activeLaneId();
    return id ? this.areaForms()[id] || null : null;
  });

  readonly selectedField = computed(() => {
    const af = this.activeAreaForm();
    return af ? af.fields.find(f => f.id === this.selectedFieldId()) || null : null;
  });

  readonly presetLanes = computed<DiagramLane[]>(() => {
    try {
      const raw = this.diagramaRaw();
      return raw ? (JSON.parse(raw) as SwimlaneDiagramState).lanes || [] : [];
    } catch {
      return [];
    }
  });

  readonly presetDiagram = computed<SwimlaneDiagramState | null>(() => {
    try {
      const raw = this.diagramaRaw();
      return raw ? JSON.parse(raw) as SwimlaneDiagramState : null;
    } catch {
      return null;
    }
  });

  ngOnInit() {
    this.socketSubscription = this.socketService.messages$.subscribe(message => this.handleSocketMessage(message));
    this.cargarAreas();
    this.cargarPolitica();
  }

  ngOnDestroy(): void {
    this.socketSubscription?.unsubscribe();
    if (this.pendingDiagramBroadcast) {
      clearTimeout(this.pendingDiagramBroadcast);
    }
    this.socketService.disconnect();
  }

  abrirModalColaboradores() {
    this.collaboratorsModalOpen.set(true);
    if (this.currentUser()?.id) {
      this.cargarColaboradores();
    }
  }

  cerrarModalColaboradores() {
    this.collaboratorsModalOpen.set(false);
  }

  private cargarAreas() {
    this.areaService.listar().subscribe({
      next: data => this.areas.set(data),
      error: () => this.error.set('No se pudieron cargar las areas')
    });
  }

  private cargarPolitica() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('ID de politica no proporcionado');
      this.loading.set(false);
      return;
    }

    this.politicaId.set(id);
    this.politicaService.obtenerPorId(id, this.currentUser()?.id).subscribe({
      next: politica => {
        this.aplicarPolitica(politica, true);
        this.cargarColaboradores();
        this.conectarSocket();
        this.loading.set(false);
      },
      error: err => {
        console.error(err);
        this.error.set('No se pudo cargar la politica de negocio');
        this.loading.set(false);
      }
    });
  }

  private conectarSocket() {
    const currentUserId = this.currentUser()?.id;
    if (!currentUserId || !this.canEditPolicy()) {
      return;
    }
    this.socketService.connect(this.politicaId(), currentUserId);
  }

  private cargarColaboradores() {
    const currentUserId = this.currentUser()?.id;
    if (!currentUserId) return;

    this.politicaService.obtenerColaboradores(this.politicaId(), currentUserId).subscribe({
      next: response => {
        this.aplicarRespuestaColaboradores(response);
        this.cargarAdministradoresDisponibles();
      },
      error: err => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'No se pudieron cargar los colaboradores.');
      }
    });
  }

  onCollaboratorSearch(value: string) {
    this.collaboratorSearch.set(value);
    this.cargarAdministradoresDisponibles();
  }

  private cargarAdministradoresDisponibles() {
    const currentUserId = this.currentUser()?.id;
    if (!currentUserId || !this.canManageCollaborators()) {
      this.availableAdmins.set([]);
      return;
    }

    this.politicaService.buscarAdministradoresDisponibles(this.politicaId(), currentUserId, this.collaboratorSearch())
      .subscribe({
        next: usuarios => this.availableAdmins.set(usuarios),
        error: err => {
          console.error(err);
          this.availableAdmins.set([]);
        }
      });
  }

  agregarColaborador(usuario: Usuario) {
    if (!usuario.id || !this.canManageCollaborators()) return;
    const nuevosIds = [...this.colaboradores().map(item => item.id).filter(Boolean), usuario.id] as string[];
    this.guardarColaboradores(nuevosIds);
  }

  quitarColaborador(usuario: Usuario) {
    if (!usuario.id || !this.canManageCollaborators()) return;
    const nuevosIds = this.colaboradores()
      .map(item => item.id)
      .filter((id): id is string => !!id && id !== usuario.id);
    this.guardarColaboradores(nuevosIds);
  }

  private guardarColaboradores(colaboradoresUsuarioIds: string[]) {
    const currentUserId = this.currentUser()?.id;
    if (!currentUserId) {
      this.error.set('Debes iniciar sesion para gestionar colaboradores.');
      return;
    }

    this.saving.set(true);
    this.politicaService.actualizarColaboradores(this.politicaId(), {
      usuarioSolicitanteId: currentUserId,
      colaboradoresUsuarioIds
    }).subscribe({
      next: response => {
        this.aplicarRespuestaColaboradores(response);
        this.cargarAdministradoresDisponibles();
        this.infoMessage.set('Colaboradores actualizados correctamente.');
        this.saving.set(false);
      },
      error: err => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'No se pudieron actualizar los colaboradores.');
        this.saving.set(false);
      }
    });
  }

  private aplicarRespuestaColaboradores(response: PoliticaColaboradoresResponse) {
    this.colaboradores.set(response.colaboradores || []);
    this.politica.update(current => current ? {
      ...current,
      creadorUsuarioId: response.creadorUsuarioId,
      colaboradoresUsuarioIds: (response.colaboradores || [])
        .map(colaborador => colaborador.id)
        .filter((id): id is string => !!id)
    } : current);
  }

  onDiagramChanged(raw: string) {
    this.diagramaRaw.set(raw);
    try {
      const parsed = JSON.parse(raw) as SwimlaneDiagramState;
      const laneList = parsed.lanes || [];
      const nodeList = parsed.nodes || [];
      this.lanes.set(laneList);
      this.nodes.set(nodeList);
      this.syncNodeForms(nodeList, laneList, this.areaForms());
    } catch {
      this.lanes.set([]);
      this.nodes.set([]);
    }

    if (this.suppressRealtimeBroadcast) {
      this.suppressRealtimeBroadcast = false;
      return;
    }

    this.programarBroadcastDiagrama(raw);
  }

  private aplicarPolitica(politica: PoliticaNegocio, mergeFormsFromDiagram: boolean) {
    this.politica.set(politica);
    this.form.patchValue({
      nombre: politica.nombre,
      descripcion: politica.descripcion || ''
    });

    this.diagramaRaw.set(politica.diagrama || '');
    try {
      const parsed = JSON.parse(politica.diagrama || '{}') as any;
      const laneList = parsed.lanes || [];
      const nodeList = parsed.nodes || [];
      this.lanes.set(laneList);
      this.nodes.set(nodeList);
      const existingForms = mergeFormsFromDiagram ? (parsed.areaForms || {}) : this.areaForms();
      this.syncNodeForms(nodeList, laneList, existingForms);
    } catch {
      this.lanes.set([]);
      this.nodes.set([]);
    }
  }

  private syncNodeForms(nodeList: DiagramNode[], laneList: DiagramLane[], existingForms: any = {}) {
    const current = { ...existingForms };
    const eligibleNodes = nodeList.filter(n => n.type !== 'start' && n.type !== 'end');
    const validNodeIds = new Set(eligibleNodes.map(n => n.id));

    for (const key of Object.keys(current)) {
      if (!validNodeIds.has(key)) delete current[key];
    }

    for (const node of eligibleNodes) {
      const lane = laneList.find(l => l.id === node.laneId);
      const laneTitle = lane ? lane.title : 'Sin área';
      
      if (!current[node.id]) {
        current[node.id] = {
          laneId: node.laneId,
          laneTitle: laneTitle,
          formName: `Formulario ${node.label || node.type}`,
          fields: []
        };
      } else {
        current[node.id] = {
          ...current[node.id],
          laneId: node.laneId,
          laneTitle: laneTitle
        };
      }
    }

    this.areaForms.set(current);

    const active = this.activeLaneId();
    if (!active || !current[active]) {
      this.activeLaneId.set(eligibleNodes[0]?.id || '');
      this.selectedFieldId.set('');
    }
  }

  updateFormName(name: string) {
    const laneId = this.activeLaneId();
    if (!laneId) return;
    const forms = { ...this.areaForms() };
    forms[laneId] = { ...forms[laneId], formName: name };
    this.areaForms.set(forms);
  }

  generarFormularioConIa() {
    const nodeId = this.activeLaneId();
    const node = this.nodes().find(n => n.id === nodeId);
    if (!node) return;

    const policyName = this.form.controls.nombre.value.trim();
    const policyDescription = this.form.controls.descripcion.value.trim();

    if (!policyName) {
      this.error.set('Por favor, escribe el nombre de la política primero.');
      return;
    }

    this.formGenerating.set(true);
    this.error.set('');

    this.politicaService.generarFormularioConIa({
      nodeId: node.id,
      nodeLabel: node.label || node.type,
      nodeType: node.type,
      laneTitle: this.getNodeLaneTitle(node),
      policyName,
      policyDescription
    }).subscribe({
      next: (response) => {
        const forms = { ...this.areaForms() };
        forms[nodeId] = {
          ...forms[nodeId],
          formName: response.formName,
          fields: response.fields.map((field: any, idx: number) => ({
            id: field.id || `field_${nodeId}_${idx + 1}`,
            type: field.type,
            label: field.label,
            placeholder: field.placeholder || '',
            required: !!field.required,
            options: field.options || [],
            matrixRows: field.matrixRows || [],
            matrixColumns: field.matrixColumns || []
          }))
        };
        this.areaForms.set(forms);
        this.formGenerating.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo generar el formulario con IA. Revisa la consola para más detalles.');
        this.formGenerating.set(false);
      }
    });
  }

  generarTodosLosFormulariosConIa() {
    const policyName = this.form.controls.nombre.value.trim();
    const policyDescription = this.form.controls.descripcion.value.trim();

    if (!policyName) {
      this.error.set('Por favor, escribe el nombre de la política primero.');
      return;
    }

    const eligibleNodes = this.getEligibleNodes();
    if (eligibleNodes.length === 0) {
      this.error.set('El diagrama no tiene nodos válidos para generar formularios.');
      return;
    }

    this.formGenerating.set(true);
    this.error.set('');

    const forms = { ...this.areaForms() };

    // 1. Process decision nodes (gateways) locally
    const gateways = eligibleNodes.filter(n => n.type === 'gateway');
    for (const node of gateways) {
      forms[node.id] = {
        laneId: node.laneId,
        laneTitle: this.getNodeLaneTitle(node),
        formName: `Formulario ${node.label || 'Decisión'}`,
        fields: [
          {
            id: `field_${node.id}_decision`,
            type: 'radio',
            label: node.label || 'Aprobar',
            placeholder: 'Seleccione una opción',
            required: true,
            options: ['Si', 'No']
          }
        ]
      };
    }

    // 2. Prepare task nodes for Gemini
    const tasks = eligibleNodes.filter(n => n.type !== 'gateway');
    if (tasks.length === 0) {
      this.areaForms.set(forms);
      this.formGenerating.set(false);
      return;
    }

    const tasksPayload = tasks.map(n => ({
      id: n.id,
      label: n.label || n.type,
      laneTitle: this.getNodeLaneTitle(n)
    }));

    this.politicaService.generarTodosLosFormulariosConIa({
      policyName,
      policyDescription,
      tasks: tasksPayload
    }).subscribe({
      next: (response) => {
        for (const [nodeId, formObj] of Object.entries(response)) {
          forms[nodeId] = {
            laneId: forms[nodeId]?.laneId || eligibleNodes.find(n => n.id === nodeId)?.laneId || '',
            laneTitle: forms[nodeId]?.laneTitle || this.getNodeLaneTitle(eligibleNodes.find(n => n.id === nodeId)!),
            formName: formObj.formName,
            fields: formObj.fields.map((field: any, idx: number) => ({
              id: field.id || `field_${nodeId}_${idx + 1}`,
              type: field.type,
              label: field.label,
              placeholder: field.placeholder || '',
              required: !!field.required,
              options: field.options || [],
              matrixRows: field.matrixRows || [],
              matrixColumns: field.matrixColumns || []
            }))
          };
        }
        this.areaForms.set(forms);
        this.formGenerating.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Error al generar los formularios con IA. Se configuraron las decisiones pero no las actividades.');
        this.areaForms.set(forms);
        this.formGenerating.set(false);
      }
    });
  }

  addField(type: FormFieldType) {
    const laneId = this.activeLaneId();
    if (!laneId) return;

    this.fieldCounter += 1;
    const newField: FormField = {
      id: `field_${laneId}_${this.fieldCounter}`,
      type,
      label: this.defaultLabel(type),
      placeholder: 'Ingrese un valor',
      required: false,
      options: type === 'select' || type === 'radio' || type === 'checkbox' ? ['Opcion 1', 'Opcion 2'] : undefined,
      matrixRows: type === 'matrix' ? ['Fila 1', 'Fila 2'] : undefined,
      matrixColumns: type === 'matrix' ? ['Columna 1', 'Columna 2'] : undefined
    };

    const forms = { ...this.areaForms() };
    forms[laneId] = { ...forms[laneId], fields: [...forms[laneId].fields, newField] };
    this.areaForms.set(forms);
    this.selectedFieldId.set(newField.id);
  }

  selectField(fieldId: string) {
    this.selectedFieldId.set(fieldId);
  }

  removeField(fieldId: string, event: MouseEvent) {
    event.stopPropagation();
    const laneId = this.activeLaneId();
    if (!laneId) return;

    const forms = { ...this.areaForms() };
    forms[laneId] = {
      ...forms[laneId],
      fields: forms[laneId].fields.filter(f => f.id !== fieldId)
    };
    this.areaForms.set(forms);
    if (this.selectedFieldId() === fieldId) this.selectedFieldId.set('');
  }

  updateField(key: 'label' | 'placeholder' | 'required', value: string | boolean) {
    const laneId = this.activeLaneId();
    const selectedId = this.selectedFieldId();
    if (!laneId || !selectedId) return;

    const forms = { ...this.areaForms() };
    forms[laneId] = {
      ...forms[laneId],
      fields: forms[laneId].fields.map(f => f.id === selectedId ? ({ ...f, [key]: value } as FormField) : f)
    };
    this.areaForms.set(forms);
  }

  updateFieldOptions(raw: string) {
    const options = raw.split(',').map(v => v.trim()).filter(Boolean);
    const laneId = this.activeLaneId();
    const selectedId = this.selectedFieldId();
    if (!laneId || !selectedId) return;

    const forms = { ...this.areaForms() };
    forms[laneId] = {
      ...forms[laneId],
      fields: forms[laneId].fields.map(f => f.id === selectedId ? ({ ...f, options } as FormField) : f)
    };
    this.areaForms.set(forms);
  }

  updateMatrixRows(raw: string) {
    const matrixRows = raw.split(',').map(v => v.trim()).filter(Boolean);
    const laneId = this.activeLaneId();
    const selectedId = this.selectedFieldId();
    if (!laneId || !selectedId) return;

    const forms = { ...this.areaForms() };
    forms[laneId] = {
      ...forms[laneId],
      fields: forms[laneId].fields.map(f => f.id === selectedId ? ({ ...f, matrixRows } as FormField) : f)
    };
    this.areaForms.set(forms);
  }

  updateMatrixColumns(raw: string) {
    const matrixColumns = raw.split(',').map(v => v.trim()).filter(Boolean);
    const laneId = this.activeLaneId();
    const selectedId = this.selectedFieldId();
    if (!laneId || !selectedId) return;

    const forms = { ...this.areaForms() };
    forms[laneId] = {
      ...forms[laneId],
      fields: forms[laneId].fields.map(f => f.id === selectedId ? ({ ...f, matrixColumns } as FormField) : f)
    };
    this.areaForms.set(forms);
  }

  guardar() {
    if (this.form.invalid) {
      this.error.set('Por favor completa todos los campos obligatorios');
      return;
    }

    const currentUserId = this.currentUser()?.id;
    if (!currentUserId) {
      this.error.set('Debes iniciar sesion para actualizar esta politica.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const flow = JSON.parse(this.diagramaRaw() || '{}');
    const diagramaCompuesto = {
      ...flow,
      areaForms: this.areaForms()
    };

    const payload: PoliticaNegocioUpdateRequest = {
      nombre: this.form.value.nombre!,
      descripcion: this.form.value.descripcion,
      diagrama: JSON.stringify(diagramaCompuesto),
      usuarioSolicitanteId: currentUserId
    };

    this.politicaService.actualizar(this.politicaId(), payload).subscribe({
      next: politica => {
        this.aplicarPolitica(politica, true);
        this.infoMessage.set('La politica fue actualizada correctamente.');
        this.saving.set(false);
      },
      error: err => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'Error al actualizar la politica de negocio');
        this.saving.set(false);
      }
    });
  }

  eliminar() {
    if (!confirm('¿Estas seguro de que deseas eliminar esta politica de negocio?')) {
      return;
    }

    const currentUserId = this.currentUser()?.id;
    if (!currentUserId) {
      this.error.set('Debes iniciar sesion para eliminar esta politica.');
      return;
    }

    this.saving.set(true);
    this.politicaService.eliminar(this.politicaId(), currentUserId).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/politicas-negocio']);
      },
      error: err => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'Error al eliminar la politica de negocio');
        this.saving.set(false);
      }
    });
  }

  cancelar() {
    this.router.navigate(['/politicas-negocio']);
  }

  private handleSocketMessage(message: PoliticaSocketMessage) {
    if (message.policyId !== this.politicaId()) return;

    if (message.type === 'presence') {
      this.onlineUsers.set(message.onlineUsers || []);
      return;
    }

    if (message.actorUserId && message.actorUserId === this.currentUser()?.id) return;

    if (message.type === 'diagram-changed' && message.diagram) {
      this.aplicarDiagramaRemoto(message.diagram, message.actor?.nombre);
      return;
    }

    if (message.type === 'policy-updated' && message.politica) {
      this.aplicarPolitica(message.politica as PoliticaNegocio, true);
      this.infoMessage.set(`La politica fue actualizada por ${message.actor?.nombre || 'otro administrador'}.`);
      return;
    }

    if (message.type === 'collaborators-updated') {
      if (message.politica) {
        this.politica.update(current => ({ ...(current || {}), ...(message.politica as PoliticaNegocio) }));
      }
      if (message.collaborators) {
        this.aplicarRespuestaColaboradores(message.collaborators as PoliticaColaboradoresResponse);
      }
      this.cargarAdministradoresDisponibles();
      this.infoMessage.set(`Los colaboradores fueron actualizados por ${message.actor?.nombre || 'otro administrador'}.`);
      return;
    }

    if (message.type === 'policy-deleted') {
      this.router.navigate(['/politicas-negocio']);
    }
  }

  private defaultLabel(type: FormFieldType): string {
    const labels: Record<FormFieldType, string> = {
      text: 'Texto corto',
      textarea: 'Texto largo',
      number: 'Numero',
      date: 'Fecha',
      select: 'Seleccione una opcion',
      radio: 'Seleccione una opcion',
      checkbox: 'Marque opciones',
      file: 'Adjuntar archivo',
      email: 'Correo electronico',
      phone: 'Telefono',
      matrix: 'Matriz'
    };
    return labels[type];
  }

  private programarBroadcastDiagrama(raw: string) {
    if (!this.canEditPolicy()) {
      return;
    }

    if (this.pendingDiagramBroadcast) {
      clearTimeout(this.pendingDiagramBroadcast);
    }

    this.pendingDiagramBroadcast = setTimeout(() => {
      this.socketService.sendDiagramChange(this.politicaId(), raw);
      this.pendingDiagramBroadcast = undefined;
    }, 45);
  }

  private aplicarDiagramaRemoto(raw: string, actorNombre?: string) {
    this.suppressRealtimeBroadcast = true;
    this.diagramaRaw.set(raw);

    try {
      const parsed = JSON.parse(raw) as SwimlaneDiagramState;
      const laneList = parsed.lanes || [];
      const nodeList = parsed.nodes || [];
      this.lanes.set(laneList);
      this.nodes.set(nodeList);
      this.syncNodeForms(nodeList, laneList, this.areaForms());
    } catch {
      this.lanes.set([]);
      this.nodes.set([]);
    }

    this.infoMessage.set(`Diagrama actualizado en tiempo real por ${actorNombre || 'otro administrador'}.`);
  }
}

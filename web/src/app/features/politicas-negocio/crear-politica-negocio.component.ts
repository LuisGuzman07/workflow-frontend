import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Area } from '../../core/models/area.model';
import { AreaService } from '../../core/services/area.service';
import { AuthService } from '../../core/services/auth.service';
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
  selector: 'app-crear-politica-negocio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DiagramComponent],
  template: `
    <section class="page-shell">
      <header class="page-hero">
        <div>
          <p class="eyebrow mb-1">Gestion base</p>
          <h3 class="title mb-1">Crear Politica de Negocio</h3>
          <p class="subtitle mb-0">Define una nueva politica de negocio con su flujo y formularios por area.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-outline-light btn-sm" type="button" (click)="abrirGeneradorIa()">Generar flujo con IA</button>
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

      <div class="row mb-4">
        <div class="col-12">
          <form [formGroup]="form" class="card policy-card">
            <div class="mb-3">
              <label for="nombre" class="form-label">Nombre de la Política</label>
              <input type="text" class="form-control" id="nombre" formControlName="nombre" placeholder="Ej: Aprobación de Compras" >
              @if (form.get('nombre')?.invalid && form.get('nombre')?.touched) {
                <div class="text-danger small mt-1">El nombre es obligatorio</div>
              }
            </div>

            <div class="mb-3">
              <label for="descripcion" class="form-label">Descripción</label>
              <textarea class="form-control" id="descripcion" formControlName="descripcion" rows="3" placeholder="Describe el propósito y alcance"></textarea>
            </div>

            <div class="mb-4">
              <label class="form-label d-block mb-3">Diseña el Flujo de Actividades</label>
              <app-swimlane-diagram
                [areas]="areas()"
                [diagramTitle]="form.controls.nombre.value || 'Nueva politica'"
                [presetDiagram]="aiDraft()"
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
              <button type="button" class="btn btn-secondary" (click)="cancelar()" [disabled]="saving()">Cancelar</button>
              <button type="button" class="btn btn-primary" (click)="guardar()" [disabled]="form.invalid || saving() || !isReadyToSave()">
                @if (saving()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>
                }
                Crear Política
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>

      @if (aiModalOpen()) {
        <div class="modal-backdrop-soft" (click)="cerrarGeneradorIa()"></div>
        <section class="ai-modal" aria-modal="true" role="dialog">
          <div class="ai-card">
            <div class="ai-head">
              <div>
                <h4>Generar flujo con IA</h4>
                <small>Describe el proceso y la IA sugerira un borrador editable.</small>
              </div>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="cerrarGeneradorIa()"></button>
            </div>

            @if (aiError()) {
              <div class="alert alert-danger py-2">{{ aiError() }}</div>
            }

            @if (aiSummary()) {
              <div class="alert alert-success py-2">{{ aiSummary() }}</div>
            }

            <div class="mb-3">
              <label class="form-label">Instrucciones del proceso</label>
              <textarea
                class="form-control"
                rows="7"
                [value]="aiPrompt()"
                (input)="aiPrompt.set($any($event.target).value)"
                placeholder="Ej: El cliente solicita una licencia, recepcion valida documentos, evaluacion revisa requisitos y aprobacion decide si procede."
              ></textarea>
            </div>

            <div class="ai-actions">
              <button
                type="button"
                class="btn btn-outline-secondary"
                (click)="toggleDictado()"
                [disabled]="aiGenerating() || !speechSupported()"
              >
                {{ listening() ? 'Detener voz' : 'Dictar por voz' }}
              </button>
              <button
                type="button"
                class="btn btn-primary"
                (click)="generarFlujoConIa()"
                [disabled]="aiGenerating()"
              >
                @if (aiGenerating()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>
                }
                Generar borrador
              </button>
            </div>
          </div>
        </section>
      }
    </section>
  `,
  styles: [`
    .page-shell {
      padding: 0.25rem 0 1rem;
    }

    .page-hero {
      background: linear-gradient(135deg, #1d2438 0%, #0d1120 100%);
      color: #fff;
      border-radius: 1.25rem;
      padding: 1.25rem 1.35rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 18px 40px rgba(7, 12, 28, 0.18);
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
      letter-spacing: -0.02em;
    }

    .subtitle {
      color: #c7d3f0;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .policy-workspace {
      width: 100%;
    }

    .policy-card {
      border: 1px solid #dee2e6;
      padding: 1rem;
    }

    .card { border: 1px solid #dee2e6; }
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
    .field-row small { display:block; color: #6b7280; text-transform: uppercase; font-size: 11px; }
    .remove-btn { border: 0; background: #fee2e2; color: #b91c1c; border-radius: 4px; padding: 4px 8px; }
    .empty-fields { color: #6b7280; font-size: 13px; padding: 10px; border: 1px dashed #cdd6e2; border-radius: 6px; }
    .modal-backdrop-soft { position: fixed; inset: 0; background: rgba(12, 18, 32, 0.42); z-index: 1040; }
    .ai-modal { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; z-index: 1050; }
    .ai-card { width: min(760px, 100%); max-height: calc(100vh - 48px); overflow: auto; border: 1px solid #d8dee6; border-radius: 14px; padding: 16px; background: #fbfcfe; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24); }
    .ai-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; margin-bottom: 12px; }
    .ai-head h4 { margin: 0; font-size: 18px; }
    .ai-head small { color: #5f6b7a; }
    .ai-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }

    @media (max-width: 992px) {
      .page-hero {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `]
})
export class CrearPoliticaNegocioComponent implements OnInit {
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly areaService = inject(AreaService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly areas = signal<Area[]>([]);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly diagramaRaw = signal('');
  readonly lanes = signal<DiagramLane[]>([]);
  readonly nodes = signal<DiagramNode[]>([]);
  readonly aiDraft = signal<SwimlaneDiagramState | null>(null);
  readonly aiModalOpen = signal(false);
  readonly aiPrompt = signal('');
  readonly aiGenerating = signal(false);
  readonly aiError = signal('');
  readonly aiSummary = signal('');
  readonly listening = signal(false);
  readonly speechSupported = signal(false);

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

  private fieldCounter = 0;
  private recognition: any = null;
  private dictationBaseText = '';

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: ['']
  });

  readonly fieldTypes: Array<{ type: FormFieldType; label: string }> = [
    { type: 'text', label: 'Texto corto' },
    { type: 'textarea', label: 'Texto largo' },
    { type: 'number', label: 'Número' },
    { type: 'date', label: 'Fecha' },
    { type: 'select', label: 'Select / Dropdown' },
    { type: 'radio', label: 'Radio' },
    { type: 'checkbox', label: 'Checkbox' },
    { type: 'file', label: 'Archivo' },
    { type: 'email', label: 'Correo' },
    { type: 'phone', label: 'Teléfono' },
    { type: 'matrix', label: 'Matriz (filas/columnas)' }
  ];

  readonly activeAreaForm = computed(() => {
    const id = this.activeLaneId();
    if (!id) return null;
    return this.areaForms()[id] || null;
  });

  readonly selectedField = computed(() => {
    const af = this.activeAreaForm();
    if (!af) return null;
    return af.fields.find(f => f.id === this.selectedFieldId()) || null;
  });

  readonly isReadyToSave = computed(() => {
    return this.lanes().length > 0 && !!this.diagramaRaw();
  });

  ngOnInit() {
    this.cargarAreas();
    this.speechSupported.set(this.getSpeechRecognitionCtor() !== null);
  }

  private cargarAreas() {
    this.areaService.listar().subscribe({
      next: (data) => this.areas.set(data),
      error: () => this.error.set('No se pudieron cargar las áreas')
    });
  }

  onDiagramChanged(raw: string) {
    this.diagramaRaw.set(raw);
    try {
      const parsed = JSON.parse(raw) as SwimlaneDiagramState;
      const laneList = parsed.lanes || [];
      const nodeList = parsed.nodes || [];
      this.lanes.set(laneList);
      this.nodes.set(nodeList);
      this.syncNodeForms(nodeList, laneList);
    } catch {
      this.lanes.set([]);
      this.nodes.set([]);
    }
  }

  abrirGeneradorIa() {
    this.aiError.set('');
    this.aiSummary.set('');
    if (!this.aiPrompt().trim()) {
      this.aiPrompt.set(this.form.controls.descripcion.value || '');
    }
    this.aiModalOpen.set(true);
  }

  cerrarGeneradorIa() {
    this.detenerDictado();
    this.aiModalOpen.set(false);
  }

  generarFlujoConIa() {
    const policyName = this.form.controls.nombre.value.trim();
    const description = this.aiPrompt().trim();

    if (!policyName) {
      this.aiError.set('Primero escribe el nombre de la politica.');
      return;
    }

    if (description.length < 10) {
      this.aiError.set('Describe el proceso con un poco mas de detalle.');
      return;
    }

    this.aiGenerating.set(true);
    this.aiError.set('');
    this.aiSummary.set('');

    this.politicaService.generarFlujoConIa({
      policyName,
      description,
      areas: this.areas()
        .filter(area => !!area.id)
        .map(area => ({ id: area.id!, title: area.nombre }))
    }).subscribe({
      next: (response) => {
        const draft = response.draft;
        if (!this.form.controls.descripcion.value?.trim()) {
          this.form.controls.descripcion.setValue(description);
        }
        this.aiDraft.set(draft);
        this.diagramaRaw.set(JSON.stringify(draft));
        this.lanes.set(draft.lanes || []);
        this.nodes.set(draft.nodes || []);
        this.syncNodeForms(draft.nodes || [], draft.lanes || []);
        this.aiSummary.set(response.summary || 'Borrador generado correctamente.');
        this.aiGenerating.set(false);
        this.aiModalOpen.set(false);
      },
      error: (err) => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.aiError.set(backendMessage || 'No se pudo generar el flujo con IA.');
        this.aiGenerating.set(false);
      }
    });
  }

  toggleDictado() {
    if (this.listening()) {
      this.detenerDictado();
      return;
    }

    const SpeechRecognition = this.getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      this.aiError.set('Tu navegador no soporta dictado por voz.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = 'es-BO';
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.dictationBaseText = this.aiPrompt().trim();

    this.recognition.onresult = (event: any) => {
      let transcript = '';
      for (let index = 0; index < event.results.length; index++) {
        transcript += event.results[index][0].transcript;
      }
      const nextPrompt = `${this.dictationBaseText} ${transcript}`.trim();
      this.aiPrompt.set(nextPrompt);
    };

    this.recognition.onerror = () => {
      this.listening.set(false);
      this.aiError.set('No se pudo capturar audio. Revisa permisos del microfono.');
    };

    this.recognition.onend = () => this.listening.set(false);
    this.listening.set(true);
    this.recognition.start();
  }

  private detenerDictado() {
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
    this.dictationBaseText = '';
    this.listening.set(false);
  }

  private getSpeechRecognitionCtor(): any {
    const browserWindow = window as any;
    return browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition || null;
  }

  private syncNodeForms(nodeList: DiagramNode[], laneList: DiagramLane[], existingForms: any = this.areaForms()) {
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
    const policyDescription = this.form.controls.descripcion.value.trim() || this.aiPrompt().trim();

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
    const policyDescription = this.form.controls.descripcion.value.trim() || this.aiPrompt().trim();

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
      options: type === 'select' || type === 'radio' || type === 'checkbox' ? ['Opción 1', 'Opción 2'] : undefined,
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
    if (this.form.invalid || !this.isReadyToSave()) {
      this.error.set('Completa nombre, flujo y formularios por cada área participante.');
      return;
    }

    const usuarioActual = this.authService.getUsuarioActual();
    if (!usuarioActual?.id) {
      this.error.set('Debes iniciar sesión como administrador para crear una política.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const flow = JSON.parse(this.diagramaRaw());
    const diagramaCompuesto = {
      ...flow,
      areaForms: this.areaForms()
    };

    const payload = {
      nombre: this.form.value.nombre!,
      descripcion: this.form.value.descripcion,
      diagrama: JSON.stringify(diagramaCompuesto),
      usuarioSolicitanteId: usuarioActual.id
    };

    this.politicaService.crear(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/politicas-negocio']);
      },
      error: (err) => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'Error al crear la política de negocio. Verifica que haya nodos y conexiones en el flujo.');
        this.saving.set(false);
      }
    });
  }

  cancelar() {
    this.router.navigate(['/politicas-negocio']);
  }

  private defaultLabel(type: FormFieldType): string {
    const labels: Record<FormFieldType, string> = {
      text: 'Texto corto', textarea: 'Texto largo', number: 'Número', date: 'Fecha',
      select: 'Seleccione una opción', radio: 'Seleccione una opción', checkbox: 'Marque opciones',
      file: 'Adjuntar archivo', email: 'Correo electrónico', phone: 'Teléfono', matrix: 'Matriz'
    };
    return labels[type];
  }
}

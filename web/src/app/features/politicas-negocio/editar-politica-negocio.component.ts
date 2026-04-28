import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Area } from '../../core/models/area.model';
import { PoliticaNegocio } from '../../core/models/politica-negocio.model';
import { AreaService } from '../../core/services/area.service';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';
import { DiagramComponent } from '../../shared/components/swimlane-diagram/diagram.component';
import { DiagramLane, SwimlaneDiagramState } from '../../shared/components/swimlane-diagram/swimlane-diagram.model';

type FormFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio' | 'checkbox' | 'file' | 'email' | 'phone';

interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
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
    <div class="container mt-4">
      <div class="row mb-4">
        <div class="col-12">
          <h2>CU6 - Editar Política de Negocio</h2>
          <p class="text-muted">Modifica la política de negocio y su flujo de actividades</p>
        </div>
      </div>

      @if (error()) {
        <div class="alert alert-danger alert-dismissible fade show" role="alert">
          {{ error() }}
          <button type="button" class="btn-close" (click)="error.set('')"></button>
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
            <form [formGroup]="form" class="card p-4">
              <div class="mb-3">
                <label for="nombre" class="form-label">Nombre de la Política</label>
                <input 
                  type="text" 
                  class="form-control" 
                  id="nombre" 
                  formControlName="nombre"
                  placeholder="Ej: Aprobación de Compras"
                >
                @if (form.get('nombre')?.invalid && form.get('nombre')?.touched) {
                  <div class="text-danger small mt-1">El nombre es obligatorio</div>
                }
              </div>

              <div class="mb-3">
                <label for="descripcion" class="form-label">Descripción</label>
                <textarea 
                  class="form-control" 
                  id="descripcion" 
                  formControlName="descripcion"
                  rows="3"
                  placeholder="Describe el propósito y alcance de esta política"
                ></textarea>
              </div>

              <div class="mb-4">
                <label class="form-label d-block mb-3">Diseña el Flujo de Actividades</label>
                <app-swimlane-diagram 
                  [areas]="areas()"
                  [presetLanes]="presetLanes()"
                  (diagramChanged)="onDiagramChanged($event)"
                ></app-swimlane-diagram>
              </div>

              @if (lanes().length > 0) {
                <div class="mb-4 form-builder-wrap">
                  <div class="builder-header">
                    <h4>Definir formularios por área</h4>
                    <small>Edita los formularios para cada área participante</small>
                  </div>

                  <div class="lane-tabs">
                    @for (lane of lanes(); track lane.id) {
                      <button
                        type="button"
                        class="lane-tab"
                        [class.active]="activeLaneId() === lane.id"
                        (click)="activeLaneId.set(lane.id)"
                      >
                        {{ lane.title }}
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
                          <input class="form-control" [value]="af.formName" (input)="updateFormName($any($event.target).value)">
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
                <button 
                  type="button" 
                  class="btn btn-secondary"
                  (click)="cancelar()"
                  [disabled]="saving()"
                >
                  Cancelar
                </button>
                <button 
                  type="button" 
                  class="btn btn-danger"
                  (click)="eliminar()"
                  [disabled]="saving()"
                >
                  Eliminar
                </button>
                <button 
                  type="button" 
                  class="btn btn-primary"
                  (click)="guardar()"
                  [disabled]="form.invalid || saving()"
                >
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>
                  }
                  Actualizar Política
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .container { max-width: 1300px; }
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
  `]
})
export class EditarPoliticaNegocioComponent implements OnInit {
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly areaService = inject(AreaService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly areas = signal<Area[]>([]);
  readonly error = signal('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly diagramaRaw = signal('');
  readonly lanes = signal<DiagramLane[]>([]);
  
  readonly areaForms = signal<Record<string, AreaForm>>({});
  readonly activeLaneId = signal<string>('');
  readonly selectedFieldId = signal<string>('');

  private politicaId = signal('');
  private fieldCounter = 0;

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
    { type: 'phone', label: 'Teléfono' }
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

  readonly presetLanes = computed<DiagramLane[]>(() => {
    try {
      const raw = this.diagramaRaw();
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SwimlaneDiagramState;
      return parsed.lanes || [];
    } catch {
      return [];
    }
  });

  ngOnInit() {
    this.cargarAreas();
    this.cargarPolitica();
  }

  private cargarAreas() {
    this.areaService.listar().subscribe({
      next: (data) => this.areas.set(data),
      error: () => this.error.set('No se pudieron cargar las áreas')
    });
  }

  private cargarPolitica() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('ID de política no proporcionado');
      this.loading.set(false);
      return;
    }

    this.politicaId.set(id);
    this.politicaService.obtenerPorId(id).subscribe({
      next: (politica: PoliticaNegocio) => {
        this.form.patchValue({
          nombre: politica.nombre,
          descripcion: politica.descripcion
        });
        
        this.diagramaRaw.set(politica.diagrama || '');
        
        try {
          const parsed = JSON.parse(politica.diagrama || '{}') as any;
          const laneList = parsed.lanes || [];
          this.lanes.set(laneList);
          
          // Cargar areaForms existentes o crearlos vacíos
          const existingForms = politica.diagrama ? (JSON.parse(politica.diagrama) as any).areaForms : {};
          this.syncAreaForms(laneList, existingForms);
        } catch (e) {
          this.lanes.set([]);
        }

        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo cargar la política de negocio');
        this.loading.set(false);
      }
    });
  }

  onDiagramChanged(raw: string) {
    this.diagramaRaw.set(raw);
    try {
      const parsed = JSON.parse(raw) as SwimlaneDiagramState;
      const laneList = parsed.lanes || [];
      this.lanes.set(laneList);
      this.syncAreaForms(laneList, this.areaForms());
    } catch {
      this.lanes.set([]);
    }
  }

  private syncAreaForms(laneList: DiagramLane[], existingForms: any = {}) {
    const current = { ...existingForms };
    const validIds = new Set(laneList.map(l => l.id));

    // Remover formularios de áreas que ya no existen
    for (const key of Object.keys(current)) {
      if (!validIds.has(key)) delete current[key];
    }

    // Crear formularios para áreas nuevas
    for (const lane of laneList) {
      if (!current[lane.id]) {
        current[lane.id] = {
          laneId: lane.id,
          laneTitle: lane.title,
          formName: `Formulario ${lane.title}`,
          fields: []
        };
      } else {
        current[lane.id] = { ...current[lane.id], laneTitle: lane.title };
      }
    }

    this.areaForms.set(current);

    const active = this.activeLaneId();
    if (!active || !current[active]) {
      this.activeLaneId.set(laneList[0]?.id || '');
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
      options: type === 'select' || type === 'radio' || type === 'checkbox' ? ['Opción 1', 'Opción 2'] : undefined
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

  guardar() {
    if (this.form.invalid) {
      this.error.set('Por favor completa todos los campos obligatorios');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const flow = JSON.parse(this.diagramaRaw() || '{}');
    const diagramaCompuesto = {
      ...flow,
      areaForms: this.areaForms()
    };

    const payload = {
      nombre: this.form.value.nombre!,
      descripcion: this.form.value.descripcion,
      diagrama: JSON.stringify(diagramaCompuesto)
    };

    this.politicaService.actualizar(this.politicaId(), payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/politicas-negocio']);
      },
      error: (err) => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'Error al actualizar la política de negocio');
        this.saving.set(false);
      }
    });
  }

  eliminar() {
    if (!confirm('¿Estás seguro de que deseas eliminar esta política de negocio?')) {
      return;
    }

    this.saving.set(true);
    this.politicaService.eliminar(this.politicaId()).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/politicas-negocio']);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Error al eliminar la política de negocio');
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
      file: 'Adjuntar archivo', email: 'Correo electrónico', phone: 'Teléfono'
    };
    return labels[type];
  }
}


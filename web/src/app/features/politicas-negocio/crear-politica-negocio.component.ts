import { Component, inject, signal, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Area } from '../../core/models/area.model';
import { AreaService } from '../../core/services/area.service';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';
import { DiagramComponent } from '../../shared/components/swimlane-diagram/diagram.component';

@Component({
  selector: 'app-crear-politica-negocio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DiagramComponent],
  template: `
    <div class="container mt-4">
      <div class="row mb-4">
        <div class="col-12">
          <h2>CU5 - Crear Política de Negocio</h2>
          <p class="text-muted">Define una nueva política de negocio con un flujo de actividades por áreas</p>
        </div>
      </div>

      @if (error()) {
        <div class="alert alert-danger alert-dismissible fade show" role="alert">
          {{ error() }}
          <button type="button" class="btn-close" (click)="error.set('')"></button>
        </div>
      }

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
                (diagramChanged)="onDiagramChanged($event)"
              ></app-swimlane-diagram>
            </div>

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
                class="btn btn-primary"
                (click)="guardar()"
                [disabled]="form.invalid || saving() || !diagramaXml()"
              >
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
  `,
  styles: [`
    .container {
      max-width: 1200px;
    }

    h2 {
      color: #333;
      font-weight: 600;
    }

    .card {
      border: 1px solid #dee2e6;
      box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
    }

    .form-label {
      font-weight: 600;
      color: #495057;
      margin-bottom: 8px;
    }

    .form-control:focus {
      border-color: #0d6efd;
      box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
    }

    button[disabled] {
      cursor: not-allowed;
      opacity: 0.6;
    }

    .spinner-border-sm {
      width: 1rem;
      height: 1rem;
      border-width: 0.2em;
    }
  `]
})
export class CrearPoliticaNegocioComponent implements OnInit {
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly areaService = inject(AreaService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly areas = signal<Area[]>([]);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly diagramaXml = signal('');

  @ViewChild(DiagramComponent) diagramEditor!: DiagramComponent;

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: ['']
  });

  ngOnInit() {
    this.cargarAreas();
  }

  private cargarAreas() {
    this.areaService.listar().subscribe({
      next: (data) => {
        this.areas.set(data);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar las áreas');
      }
    });
  }

  onDiagramChanged(xml: string) {
    this.diagramaXml.set(xml);
  }

  guardar() {
    if (this.form.invalid || !this.diagramaXml()) {
      this.error.set('Por favor completa todos los campos y el diagrama');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const payload = {
      nombre: this.form.value.nombre!,
      descripcion: this.form.value.descripcion,
      diagrama: this.diagramaXml()
    };

    this.politicaService.crear(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/politicas-negocio']);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Error al crear la política de negocio');
        this.saving.set(false);
      }
    });
  }

  cancelar() {
    this.router.navigate(['/politicas-negocio']);
  }
}

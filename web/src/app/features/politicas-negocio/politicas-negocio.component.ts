import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PoliticaNegocio } from '../../core/models/politica-negocio.model';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';

@Component({
  selector: 'app-politicas-negocio',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container mt-4">
      <div class="row mb-4">
        <div class="col-6">
          <h2>Políticas de Negocio</h2>
        </div>
        <div class="col-6 text-end">
          <a href="/politicas-negocio/crear" class="btn btn-primary">
            <i class="bi bi-plus-circle"></i> Nueva Política
          </a>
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
      } @else if (politicas().length === 0) {
        <div class="alert alert-info">
          <p class="mb-0">No hay políticas de negocio registradas. 
            <a href="/politicas-negocio/crear">Crea la primera política</a>
          </p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover">
            <thead class="table-light">
              <tr>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Creado</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (politica of politicas(); track politica.id) {
                <tr>
                  <td>
                    <strong>{{ politica.nombre }}</strong>
                  </td>
                  <td>
                    <span class="text-muted">{{ politica.descripcion || '—' }}</span>
                  </td>
                  <td>
                    <small class="text-muted">{{ politica.createdAt | date:'short' }}</small>
                  </td>
                  <td class="text-end">
                    <a 
                      [routerLink]="['/politicas-negocio', politica.id, 'editar']"
                      class="btn btn-sm btn-outline-primary"
                    >
                      Editar
                    </a>
                    <button 
                      type="button" 
                      class="btn btn-sm btn-outline-danger"
                      (click)="eliminar(politica.id!)"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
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

    .table {
      margin-bottom: 0;
    }

    .table thead th {
      border-top: 1px solid #dee2e6;
      font-weight: 600;
      color: #495057;
    }

    .table tbody tr:hover {
      background-color: #f8f9fa;
    }

    .btn-sm {
      padding: 0.375rem 0.75rem;
      font-size: 0.875rem;
    }

    .text-muted {
      color: #6c757d !important;
    }
  `]
})
export class PoliticasNegocioComponent implements OnInit {
  private readonly politicaService = inject(PoliticaNegocioService);

  readonly politicas = signal<PoliticaNegocio[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.loading.set(true);
    this.error.set('');
    
    this.politicaService.listar().subscribe({
      next: (data) => {
        this.politicas.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar las políticas de negocio');
        this.loading.set(false);
      }
    });
  }

  eliminar(id: string) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta política de negocio?')) {
      return;
    }

    this.politicaService.eliminar(id).subscribe({
      next: () => {
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('Error al eliminar la política de negocio');
      }
    });
  }
}

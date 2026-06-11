import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PoliticaNegocio } from '../../core/models/politica-negocio.model';
import { AuthService } from '../../core/services/auth.service';
import { PoliticaNegocioService } from '../../core/services/politica-negocio.service';

@Component({
  selector: 'app-politicas-negocio-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-shell">
      <header class="page-hero">
        <div>
          <p class="eyebrow mb-1">Workflow</p>
          <h3 class="title mb-1">Politicas de Negocio</h3>
          <p class="subtitle mb-0">Administracion de politicas para los procesos del workflow.</p>
        </div>
        <div class="hero-actions">
          <a [routerLink]="['/politicas-negocio/crear']" class="btn btn-info btn-sm text-white" role="button">
            Nueva politica
          </a>
        </div>
      </header>

      @if (error()) {
        <div class="status-box error">{{ error() }}</div>
      }

      @if (loading()) {
        <div class="status-box">Cargando politicas...</div>
      } @else {
        <div class="table-card shadow-sm">
          <div class="table-head">
            <div>
              <h5 class="mb-1">Registro de politicas</h5>
              <small class="text-muted">Total de politicas</small>
            </div>
            <div class="badge bg-primary-subtle text-primary">{{ politicas().length }} registros</div>
          </div>

          @if (politicas().length === 0) {
            <div class="empty-state">
              <p class="mb-2">No hay politicas de negocio registradas.</p>
              <a [routerLink]="['/politicas-negocio/crear']" class="btn btn-outline-primary btn-sm">Crear la primera politica</a>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0 data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Descripcion</th>
                    <th>Creado</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (politica of politicas(); track politica.id) {
                    <tr>
                      <td class="fw-semibold">{{ politica.nombre }}</td>
                      <td class="text-muted">{{ politica.descripcion || '-' }}</td>
                      <td class="text-muted">{{ politica.createdAt | date: 'short' }}</td>
                      <td class="text-end">
                        <a
                          [routerLink]="['/politicas-negocio', politica.id, 'editar']"
                          class="btn btn-outline-primary btn-sm me-2"
                        >
                          Editar
                        </a>
                        <button
                          type="button"
                          class="btn btn-outline-danger btn-sm"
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
      margin-bottom: 0.5rem;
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

    .table-card {
      background: #fff;
      border-radius: 1rem;
      border: 1px solid #e8edf7;
      overflow: hidden;
    }

    .table-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1rem 0.75rem;
    }

    .data-table thead th {
      background: #f8fbff;
      color: #55627d;
      font-size: 0.84rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid #e8edf7;
    }

    .data-table tbody tr:hover {
      background: #f5faff;
    }

    .status-box {
      background: #fff;
      border: 1px solid #e8edf7;
      border-left: 4px solid #0d6efd;
      border-radius: 0.85rem;
      padding: 0.9rem 1rem;
      margin-bottom: 1rem;
      color: #49566f;
    }

    .status-box.error {
      border-left-color: #dc3545;
    }

    .empty-state {
      padding: 1rem;
      color: #55627d;
      border-top: 1px solid #eef2f9;
    }

    @media (max-width: 992px) {
      .page-hero {
        flex-direction: column;
        align-items: flex-start;
      }

      .table-head {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.75rem;
      }
    }
  `]
})
export class PoliticasNegocioListComponent implements OnInit {
  private readonly politicaService = inject(PoliticaNegocioService);
  private readonly authService = inject(AuthService);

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
        this.error.set('No se pudieron cargar las politicas de negocio');
        this.loading.set(false);
      },
    });
  }

  eliminar(id: string) {
    if (!confirm('Estas seguro de que deseas eliminar esta politica de negocio?')) {
      return;
    }

    const usuarioActual = this.authService.getUsuarioActual();
    if (!usuarioActual?.id) {
      this.error.set('Debes iniciar sesión para eliminar una política.');
      return;
    }

    this.politicaService.eliminar(id, usuarioActual.id).subscribe({
      next: () => {
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('Error al eliminar la politica de negocio');
      },
    });
  }
}

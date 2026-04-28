import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';

import { AuthService } from '../../core/services/auth.service';
import { DashboardService, DashboardCounts } from '../../core/services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);

  readonly usuario = computed(() => this.authService.getUsuarioActual());

  readonly loading = signal(true);
  readonly error = signal('');
  readonly counts = signal<DashboardCounts>({ politicas: 0, areas: 0, usuarios: 0, tramites: 0, tareasPendientes: 0 });

  constructor() {
    this.cargarCounts();
  }

  private cargarCounts(): void {
    this.loading.set(true);
    this.error.set('');
    this.dashboardService.obtenerCounts().subscribe({
      next: (c) => {
        this.counts.set(c);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar counts', err);
        this.error.set('No se pudieron cargar las métricas.');
        this.loading.set(false);
      }
    });
  }
}

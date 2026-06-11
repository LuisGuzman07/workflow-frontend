import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, OnInit } from '@angular/core';

import { AuthService } from '../../core/services/auth.service';
import { RoleService } from '../../core/services/role.service';
import { DashboardService, DashboardCounts } from '../../core/services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly roleService = inject(RoleService);
  private readonly dashboardService = inject(DashboardService);

  readonly usuario = computed(() => this.authService.getUsuarioActual());
  readonly esCliente = signal(false);
  readonly esFuncionario = signal(false);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly counts = signal<DashboardCounts>({ politicas: 0, areas: 0, usuarios: 0, tramites: 0, tareasPendientes: 0 });

  ngOnInit() {
    this.detectarRol();
    this.cargarCounts();
  }

  private detectarRol(): void {
    const usuario = this.authService.getUsuarioActual();
    if (!usuario?.rolId) {
      return;
    }

    this.roleService.listar().subscribe({
      next: (roles) => {
        const rol = roles.find((r) => r.id === usuario.rolId);
        const nombre = (rol?.nombre || '').toLowerCase();
        this.esCliente.set(nombre.includes('cliente'));
        this.esFuncionario.set(nombre.includes('funcionario'));
      },
      error: () => {
        this.esCliente.set(false);
        this.esFuncionario.set(false);
      }
    });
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

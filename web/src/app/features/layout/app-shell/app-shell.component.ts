import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { RoleService } from '../../../core/services/role.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss'
})
export class AppShellComponent {
  private readonly authService = inject(AuthService);
  private readonly roleService = inject(RoleService);
  private readonly router = inject(Router);
  private readonly collapsedStorageKey = 'workflow_sidebar_collapsed';

  readonly usuario = computed(() => this.authService.getUsuarioActual());
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(this.readCollapsedState());
  readonly esFuncionario = signal(false);
  readonly esCliente = signal(false);
  readonly esAdmin = signal(false);

  constructor() {
    this.detectarRol();
  }

  toggleSidebar(): void {
    if (this.isDesktop()) {
      const next = !this.sidebarCollapsed();
      this.sidebarCollapsed.set(next);
      localStorage.setItem(this.collapsedStorageKey, String(next));
      return;
    }

    this.sidebarOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  cerrarSesion(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.authService.cerrarSesion();
        this.router.navigateByUrl('/login');
      },
      error: () => {
        this.authService.cerrarSesion();
        this.router.navigateByUrl('/login');
      }
    });
  }

  irATareasPendientes(): void {
    this.router.navigateByUrl('/tareas/completar');
  }

  private isDesktop(): boolean {
    return typeof window !== 'undefined' && window.innerWidth > 992;
  }

  private readCollapsedState(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return localStorage.getItem(this.collapsedStorageKey) === 'true';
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
        this.esFuncionario.set(nombre.includes('funcionario'));
        this.esCliente.set(nombre.includes('cliente'));
        this.esAdmin.set(nombre.includes('administrador') || nombre.includes('admin'));
      },
      error: () => {
        this.esFuncionario.set(false);
        this.esCliente.set(false);
        this.esAdmin.set(false);
      }
    });
  }
}

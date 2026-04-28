import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss'
})
export class AppShellComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly collapsedStorageKey = 'workflow_sidebar_collapsed';

  readonly usuario = computed(() => this.authService.getUsuarioActual());
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(this.readCollapsedState());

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

  private isDesktop(): boolean {
    return typeof window !== 'undefined' && window.innerWidth > 992;
  }

  private readCollapsedState(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return localStorage.getItem(this.collapsedStorageKey) === 'true';
  }
}

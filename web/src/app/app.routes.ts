import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { AppShellComponent } from './features/layout/app-shell/app-shell.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { AreasComponent } from './features/areas/areas.component';
import { UsersComponent } from './features/users/users.component';
import { RolesComponent } from './features/roles/roles.component';
import { PoliticasNegocioComponent } from './features/politicas-negocio/politicas-negocio.component';
import { CrearPoliticaNegocioComponent } from './features/politicas-negocio/crear-politica-negocio.component';
import { EditarPoliticaNegocioComponent } from './features/politicas-negocio/editar-politica-negocio.component';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'login' },
	// path: 'login', component: LoginComponent, canActivate: [guestGuard] },
	{ path: 'login', component: LoginComponent },
	{
		path: '',
		component: AppShellComponent,
		canActivate: [authGuard],
		children: [
			{ path: 'dashboard', component: DashboardComponent },
			{ path: 'areas', component: AreasComponent },
			{ path: 'usuarios', component: UsersComponent },
			{ path: 'roles', component: RolesComponent },
			{ path: 'politicas-negocio', component: PoliticasNegocioComponent },
			{ path: 'politicas-negocio/crear', component: CrearPoliticaNegocioComponent },
			{ path: 'politicas-negocio/:id/editar', component: EditarPoliticaNegocioComponent },
			{ path: '', pathMatch: 'full', redirectTo: 'dashboard' }
		]
	},
	{ path: '**', redirectTo: 'login' }
];

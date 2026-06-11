import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { AppShellComponent } from './features/layout/app-shell/app-shell.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { AreasComponent } from './features/areas/areas.component';
import { UsersComponent } from './features/users/users.component';
import { RolesComponent } from './features/roles/roles.component';
import { ClientesComponent } from './features/clientes/clientes.component';
import { PoliticasNegocioListComponent } from './features/politicas-negocio/politicas-negocio-list.component';
import { CrearPoliticaNegocioComponent } from './features/politicas-negocio/crear-politica-negocio.component';
import { EditarPoliticaNegocioComponent } from './features/politicas-negocio/editar-politica-negocio.component';
import { CompletarTareaComponent } from './features/tareas/completar-tarea/completar-tarea.component';
import { SeguimientoTramitesComponent } from './features/tareas/seguimiento-tramites/seguimiento-tramites.component';
import { IniciarTramiteComponent } from './features/clientes-portal/iniciar-tramite.component';
import { GestionarDocumentosComponent } from './features/clientes-portal/gestionar-documentos.component';
import { ConsultarEstadoComponent } from './features/clientes-portal/consultar-estado.component';
import { RegistrarAudioComponent } from './features/clientes-portal/registrar-audio.component';
import { SugerirPoliticaComponent } from './features/clientes-portal/sugerir-politica.component';
import { GestionarVersionesComponent } from './features/funcionario-portal/gestionar-versiones.component';
import { ColaborarDocumentosComponent } from './features/funcionario-portal/colaborar-documentos.component';
import { ExtraerInformacionComponent } from './features/funcionario-portal/extraer-informacion.component';
import { CompletarFormulariosComponent } from './features/funcionario-portal/completar-formularios.component';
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
			{ path: 'clientes', component: ClientesComponent },
			{ path: 'politicas-negocio', component: PoliticasNegocioListComponent },
			{ path: 'politicas-negocio/crear', component: CrearPoliticaNegocioComponent },
			{ path: 'politicas-negocio/:id/editar', component: EditarPoliticaNegocioComponent },
			{ path: 'tareas/completar', component: CompletarTareaComponent },
			{ path: 'tareas/seguimiento', component: SeguimientoTramitesComponent },
			{ path: 'clientes/iniciar-tramite', component: IniciarTramiteComponent },
			{ path: 'clientes/gestionar-documentos', component: GestionarDocumentosComponent },
			{ path: 'clientes/consultar-estado', component: ConsultarEstadoComponent },
			{ path: 'clientes/registrar-audio', component: RegistrarAudioComponent },
			{ path: 'clientes/sugerir-politica', component: SugerirPoliticaComponent },
			{ path: 'funcionario/gestionar-versiones', component: GestionarVersionesComponent },
			{ path: 'funcionario/colaborar-documentos', component: ColaborarDocumentosComponent },
			{ path: 'funcionario/extraer-informacion', component: ExtraerInformacionComponent },
			{ path: 'funcionario/completar-formularios', component: CompletarFormulariosComponent },
			{ path: '', pathMatch: 'full', redirectTo: 'dashboard' }
		]
	},
	{ path: '**', redirectTo: 'login' }
];

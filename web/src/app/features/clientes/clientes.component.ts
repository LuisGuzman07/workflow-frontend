import { CommonModule } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Cliente } from '../../core/models/cliente.model';
import { ClienteService } from '../../core/services/cliente.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './clientes.component.html',
  styleUrl: './clientes.component.scss'
})
export class ClientesComponent implements OnInit {
  private readonly clienteService = inject(ClienteService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly clientes = signal<Cliente[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly formOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: [''],
    nit: [''],
    crearUsuarioAsociado: [false],
    password: ['']
  });

  ngOnInit() {
    this.cargar();
    
    // Configurar validación condicional para el campo contraseña
    this.form.controls.crearUsuarioAsociado.valueChanges.subscribe(value => {
      const passwordCtrl = this.form.controls.password;
      if (value && !this.editingId()) {
        passwordCtrl.setValidators([Validators.required, Validators.minLength(6)]);
      } else {
        passwordCtrl.clearValidators();
      }
      passwordCtrl.updateValueAndValidity();
    });
  }

  cargar() {
    this.loading.set(true);
    this.error.set('');
    this.clienteService.listar().subscribe({
      next: (data) => {
        this.clientes.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los clientes');
        this.loading.set(false);
      }
    });
  }



  abrirCrear() {
    this.editingId.set(null);
    this.form.reset({
      nombre: '',
      correo: '',
      telefono: '',
      nit: '',
      crearUsuarioAsociado: false,
      password: ''
    });
    this.formOpen.set(true);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editingId();
    const raw = this.form.getRawValue();

    const payload = {
      nombre: raw.nombre,
      correo: raw.correo,
      telefono: raw.telefono || undefined,
      nit: raw.nit || undefined,
      crearUsuarioAsociado: raw.crearUsuarioAsociado,
      password: raw.password || undefined
    };

    if (id) {
      this.clienteService.actualizar(id, payload).subscribe({
        next: () => {
          this.cerrarFormulario();
          this.cargar();
        },
        error: (err) => {
          console.error(err);
          const backendMessage = err?.error?.message || err?.error?.error || '';
          this.error.set(backendMessage || 'No se pudo actualizar el cliente');
        }
      });
      return;
    }

    this.clienteService.crear(payload).subscribe({
      next: () => {
        this.cerrarFormulario();
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        const backendMessage = err?.error?.message || err?.error?.error || '';
        this.error.set(backendMessage || 'No se pudo crear el cliente');
      }
    });
  }

  editar(cliente: Cliente) {
    if (!cliente.id) {
      return;
    }

    this.error.set('');
    this.editingId.set(cliente.id);
    this.form.patchValue({
      nombre: cliente.nombre,
      correo: cliente.correo,
      telefono: cliente.telefono ?? '',
      nit: cliente.nit ?? '',
      crearUsuarioAsociado: !!cliente.usuarioId,
      password: ''
    });
    this.formOpen.set(true);
  }

  cerrarFormulario() {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.error.set('');
    this.form.reset();
  }

  eliminar(cliente: Cliente) {
    if (!cliente.id) {
      return;
    }

    const mensaje = cliente.usuarioId 
      ? `¿Eliminar el cliente "${cliente.nombre}"? (Esto también eliminará su usuario de acceso)`
      : `¿Eliminar el cliente "${cliente.nombre}"?`;

    const confirmado = confirm(mensaje);
    if (!confirmado) {
      return;
    }

    this.clienteService.eliminar(cliente.id).subscribe({
      next: () => {
        if (this.editingId() === cliente.id) {
          this.cerrarFormulario();
        }
        this.cargar();
      },
      error: (err) => {
        console.error(err);
        this.error.set('No se pudo eliminar el cliente');
      }
    });
  }


}

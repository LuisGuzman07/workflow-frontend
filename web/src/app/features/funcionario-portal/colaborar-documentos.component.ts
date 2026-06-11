import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ColaboradorDoc {
  id: number;
  nombreDocumento: string;
  cliente: string;
  encargadoPrincipal: string;
  colaboradores: string[];
  notas: { autor: string; texto: string; fecha: string }[];
}

@Component({
  selector: 'app-colaborar-documentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="portal-container">
      <header class="portal-hero mb-4">
        <div>
          <span class="eyebrow">Funcionario Portal</span>
          <h2 class="title h3 mb-1">Colaboración en Documentos</h2>
          <p class="subtitle mb-0">Comparte, revisa y añade notas de colaboración junto con otros funcionarios del workflow.</p>
        </div>
      </header>

      <div class="row g-4">
        <!-- Listado de documentos en colaboración -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white">
            <div class="card-body p-4">
              <h5 class="fw-bold text-dark mb-3">Documentos Compartidos</h5>
              
              <div class="d-flex flex-column gap-3">
                <div 
                  *ngFor="let doc of documentos(); let idx = index" 
                  class="p-3 rounded-4 cursor-pointer"
                  [class.active-item]="selectedDoc()?.id === doc.id"
                  (click)="selectedDoc.set(doc)"
                  style="background: #f8fbff; border: 1px solid #e8edf7;"
                >
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex align-items-center gap-2">
                      <svg width="20" height="20" fill="currentColor" class="text-primary"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2c1.66 0 3-1.34 3-3S7.66 4 6 4 3 5.34 3 7s1.34 3 3 3zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                      <span class="fw-bold text-dark">{{ doc.nombreDocumento }}</span>
                    </div>
                    <span class="badge bg-secondary-subtle text-secondary-emphasis small">{{ doc.colaboradores.length }} Colaboradores</span>
                  </div>
                  
                  <div class="small text-muted mb-2">Cliente: <strong>{{ doc.cliente }}</strong></div>
                  
                  <div class="d-flex flex-wrap gap-1 mt-1">
                    <span class="badge bg-primary-subtle text-primary small">Líder: {{ doc.encargadoPrincipal }}</span>
                    <span *ngFor="let col of doc.colaboradores" class="badge bg-light text-dark small border">{{ col }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel de discusión y notas -->
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm rounded-4 bg-white h-100">
            <div class="card-body p-4 d-flex flex-column justify-content-between">
              <div>
                <h5 class="fw-bold text-dark mb-3">Notas de Colaboración</h5>
                
                <div *ngIf="!selectedDoc()" class="text-center py-5 text-muted bg-light rounded-4">
                  <p class="mb-0 small fw-medium">Selecciona un documento para ver y añadir notas de colaboración.</p>
                </div>

                <div *ngIf="selectedDoc()" class="d-flex flex-column gap-3">
                  <!-- Listado de colaboradores a añadir -->
                  <div class="p-3 bg-light rounded-4 mb-2 d-flex justify-content-between align-items-center">
                    <div>
                      <small class="text-muted d-block">Agregar Colaborador</small>
                      <select [(ngModel)]="selectedNewCollab" class="form-select form-select-sm rounded-3 mt-1">
                        <option value="Alex">Alex (Legal)</option>
                        <option value="Gus">Gus (Evaluación)</option>
                        <option value="Alan">Alan (Desembolso)</option>
                      </select>
                    </div>
                    <button class="btn btn-primary btn-sm rounded-3" (click)="addCollab()">Agregar</button>
                  </div>

                  <!-- Muro de notas -->
                  <div class="notes-feed d-flex flex-column gap-2" style="max-height: 250px; overflow-y: auto;">
                    <div 
                      *ngFor="let nota of selectedDoc()?.notas" 
                      class="p-2 rounded-3 border" 
                      style="background: #fafbfc;"
                    >
                      <div class="d-flex justify-content-between small mb-1">
                        <strong class="text-dark">{{ nota.autor }}</strong>
                        <span class="text-muted" style="font-size: 0.75rem;">{{ nota.fecha }}</span>
                      </div>
                      <p class="mb-0 small text-dark">{{ nota.texto }}</p>
                    </div>
                    <div *ngIf="selectedDoc()?.notas?.length === 0" class="text-muted small text-center py-4">
                      No hay notas registradas para este documento.
                    </div>
                  </div>
                </div>
              </div>

              <!-- Input para nueva nota -->
              <div *ngIf="selectedDoc()" class="border-top pt-3 mt-3">
                <div class="input-group">
                  <input 
                    [(ngModel)]="newNoteText" 
                    type="text" 
                    class="form-control rounded-start-3" 
                    placeholder="Escribe una nota interna para los colaboradores..." 
                    (keyup.enter)="postNote()"
                  />
                  <button class="btn btn-primary rounded-end-3" (click)="postNote()">Enviar</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .portal-container {
      max-width: 1100px;
      margin: 0 auto;
    }
    .portal-hero {
      background: linear-gradient(135deg, #141a2a 0%, #0c1120 100%);
      color: #fff;
      border-radius: 1.25rem;
      padding: 1.5rem 2rem;
      box-shadow: 0 18px 40px rgba(7, 12, 28, 0.15);
    }
    .eyebrow {
      color: #8ecbff;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-size: 0.78rem;
    }
    .title {
      font-weight: 800;
    }
    .subtitle {
      color: #c7d3f0;
    }
    .active-item {
      border-color: #0d6efd !important;
      background: #f1f6ff !important;
    }
    .cursor-pointer {
      cursor: pointer;
    }
  `]
})
export class ColaborarDocumentosComponent {
  readonly documentos = signal<ColaboradorDoc[]>([
    {
      id: 1,
      nombreDocumento: 'Boleta_Pago_Mayo.pdf',
      cliente: 'Juan Perez',
      encargadoPrincipal: 'Mark Rios',
      colaboradores: ['Alex'],
      notas: [
        { autor: 'Mark Rios', texto: 'Revisé la boleta de pago pero el NIT no coincide con el registro original.', fecha: '2026-06-11 08:30' },
        { autor: 'Alex', texto: 'Ya me contacté con el cliente para que suba una nueva versión en PDF.', fecha: '2026-06-11 08:45' }
      ]
    },
    {
      id: 2,
      nombreDocumento: 'Certificado_Trabajo.pdf',
      cliente: 'Maria Gomez',
      encargadoPrincipal: 'Alex',
      colaboradores: ['Gus'],
      notas: [
        { autor: 'Gus', texto: 'El certificado tiene el logo de la empresa y la firma digital verificada.', fecha: '2026-06-10 17:00' }
      ]
    }
  ]);

  readonly selectedDoc = signal<ColaboradorDoc | null>(null);
  selectedNewCollab = 'Gus';
  newNoteText = '';

  addCollab() {
    const doc = this.selectedDoc();
    if (!doc) return;

    if (doc.colaboradores.includes(this.selectedNewCollab)) {
      alert('Este funcionario ya es colaborador de este documento.');
      return;
    }

    this.documentos.update((prev) => 
      prev.map((d) => 
        d.id === doc.id 
          ? { ...d, colaboradores: [...d.colaboradores, this.selectedNewCollab] } 
          : d
      )
    );

    // Refresh selected doc
    const updated = this.documentos().find((d) => d.id === doc.id);
    if (updated) {
      this.selectedDoc.set(updated);
    }
  }

  postNote() {
    const doc = this.selectedDoc();
    if (!doc || !this.newNoteText.trim()) return;

    const nuevaNota = {
      autor: 'Funcionario',
      texto: this.newNoteText,
      fecha: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    this.documentos.update((prev) => 
      prev.map((d) => 
        d.id === doc.id 
          ? { ...d, notas: [...d.notas, nuevaNota] } 
          : d
      )
    );

    // Refresh selected doc
    const updated = this.documentos().find((d) => d.id === doc.id);
    if (updated) {
      this.selectedDoc.set(updated);
    }

    this.newNoteText = '';
  }
}

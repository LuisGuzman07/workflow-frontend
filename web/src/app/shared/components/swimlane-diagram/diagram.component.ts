import {
  AfterViewChecked,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Area } from '../../../core/models/area.model';
import { EventComponent } from './nodes/event.component';
import { GatewayComponent } from './nodes/gateway.component';
import { TaskComponent } from './nodes/task.component';
import {
  DiagramFlow,
  DiagramLane,
  DiagramNode,
  DiagramNodeType,
  SwimlaneDiagramState
} from './swimlane-diagram.model';

@Component({
  selector: 'app-swimlane-diagram',
  standalone: true,
  imports: [CommonModule, TaskComponent, GatewayComponent, EventComponent],
  template: `
    <div class="diagram-shell">
      <aside class="palette">
        <h4>Áreas disponibles</h4>
        <div class="areas-list">
          @for (area of availableAreas(); track area.id) {
            <button type="button" class="area-chip" (click)="addLane(area)">
              <strong>{{ area.nombre }}</strong>
              <small>{{ area.descripcion }}</small>
            </button>
          }
        </div>

        <div class="toolbox">
          <h5>Elemento a insertar</h5>
          <div class="tool-actions">
            <button type="button" [class.active]="selectedNodeType() === 'task'" (click)="selectedNodeType.set('task')">Task</button>
            <button type="button" [class.active]="selectedNodeType() === 'gateway'" (click)="selectedNodeType.set('gateway')">Gateway</button>
            <button type="button" [class.active]="selectedNodeType() === 'event'" (click)="selectedNodeType.set('event')">Event</button>
          </div>
          <small>Click en una celda para agregar el elemento seleccionado.</small>
        </div>

        <div class="toolbox">
          <h5>Conexiones</h5>
          <small>Selecciona nodo origen y luego nodo destino para crear un flow.</small>
          @if (pendingConnectionFrom()) {
            <div class="conn-state">Origen: {{ pendingConnectionFrom() }}</div>
          }
          <button type="button" class="clear-btn" (click)="clearSelection()">Limpiar selección</button>
        </div>
      </aside>

      <section class="canvas-wrap" #canvasWrap>
        @if (lanes().length === 0) {
          <div class="empty-state">Agrega al menos un área para construir el flujo.</div>
        } @else {
          <div
            class="lane-grid"
            [style.gridTemplateColumns]="gridTemplateColumns()"
          >
            @for (lane of lanes(); track lane.id) {
              <div class="lane-header">{{ lane.title }}</div>
            }

            @for (row of rows(); track row) {
              @for (lane of lanes(); track lane.id) {
                <div class="lane-cell" (click)="addNode(lane.id, row)">
                  @for (node of nodesByCell(lane.id, row); track node.id) {
                    <button
                      type="button"
                      class="node-anchor"
                      [attr.data-node-id]="node.id"
                      (click)="onNodeClick(node, $event)"
                    >
                      @switch (node.type) {
                        @case ('task') {
                          <app-task-node [label]="node.label" [subLabel]="node.subLabel || ''"></app-task-node>
                        }
                        @case ('gateway') {
                          <app-gateway-node [label]="node.label" [subLabel]="node.subLabel || ''"></app-gateway-node>
                        }
                        @case ('event') {
                          <app-event-node [label]="node.label"></app-event-node>
                        }
                      }
                    </button>
                  }
                </div>
              }
            }
          </div>

          <svg class="flow-layer" [attr.viewBox]="svgViewBox()" preserveAspectRatio="none">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#2d3748"></path>
              </marker>
            </defs>
            @for (line of flowLines(); track line.id) {
              <g>
                <line
                  [attr.x1]="line.x1"
                  [attr.y1]="line.y1"
                  [attr.x2]="line.x2"
                  [attr.y2]="line.y2"
                  stroke="#2d3748"
                  stroke-width="2.2"
                  marker-end="url(#arrow)"
                />
                @if (line.label) {
                  <text [attr.x]="(line.x1 + line.x2) / 2" [attr.y]="(line.y1 + line.y2) / 2 - 8" class="flow-label">
                    {{ line.label }}
                  </text>
                }
              </g>
            }
          </svg>
        }
      </section>
    </div>
  `,
  styles: [`
    .diagram-shell {
      display: grid;
      grid-template-columns: 220px 1fr;
      border: 1px solid #c5ccd5;
      border-radius: 8px;
      overflow: hidden;
      min-height: 620px;
      background: #f5f7fa;
    }

    .palette {
      background: #eef2f7;
      border-right: 1px solid #c9d1da;
      padding: 14px;
      display: grid;
      gap: 12px;
      align-content: start;
    }

    .palette h4, .palette h5 {
      margin: 0;
      color: #2c3f50;
    }

    .areas-list {
      display: grid;
      gap: 8px;
    }

    .area-chip {
      border: 1px solid #2f74ff;
      border-radius: 8px;
      background: #fff;
      padding: 8px;
      text-align: left;
      display: grid;
      gap: 4px;
      cursor: pointer;
      color: #1e57c8;
    }

    .area-chip small {
      color: #4f6175;
      font-size: 12px;
    }

    .toolbox {
      background: #fff;
      border: 1px solid #d6dde6;
      border-radius: 8px;
      padding: 10px;
      display: grid;
      gap: 8px;
      font-size: 12px;
      color: #4f6175;
    }

    .tool-actions {
      display: flex;
      gap: 6px;
    }

    .tool-actions button,
    .clear-btn {
      border: 1px solid #b9c6d8;
      background: #f8fafc;
      border-radius: 6px;
      font-size: 12px;
      padding: 4px 8px;
      cursor: pointer;
    }

    .tool-actions button.active {
      background: #e2ebff;
      border-color: #2f74ff;
      color: #154bb3;
      font-weight: 600;
    }

    .conn-state {
      font-family: ui-monospace, Consolas, monospace;
      font-size: 11px;
      color: #263747;
      background: #ecf2f9;
      border-radius: 6px;
      padding: 6px;
    }

    .canvas-wrap {
      position: relative;
      overflow-y: auto;
      overflow-x: hidden;
      background: #f2f2f2;
      padding: 2px;
    }

    .empty-state {
      height: 100%;
      min-height: 580px;
      display: grid;
      place-items: center;
      color: #66778a;
      font-size: 18px;
    }

    .lane-grid {
      display: grid;
      grid-auto-rows: minmax(74px, auto) repeat(8, 130px);
      min-width: 100%;
      position: relative;
      z-index: 2;
    }

    .lane-header {
      border: 1px solid #4a5568;
      border-bottom-width: 2px;
      background: #e1e5eb;
      color: #2f3c4b;
      font-size: clamp(14px, 1.2vw, 24px);
      font-weight: 500;
      letter-spacing: 0.2px;
      display: grid;
      place-items: center;
      min-height: 74px;
      padding: 8px;
      text-align: center;
    }

    .lane-cell {
      border: 1px solid #4a5568;
      padding: 6px;
      display: grid;
      place-items: center;
      min-height: 130px;
      background: #f2f2f2;
    }

    .node-anchor {
      border: 0;
      padding: 0;
      background: transparent;
      cursor: pointer;
      position: relative;
      z-index: 3;
    }

    .node-anchor:focus-visible {
      outline: 2px solid #2f74ff;
      outline-offset: 4px;
    }

    .flow-layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
    }

    .flow-label {
      font-size: 13px;
      fill: #1f2937;
      paint-order: stroke;
      stroke: #f2f2f2;
      stroke-width: 3px;
      font-weight: 600;
    }
  `]
})
export class DiagramComponent implements AfterViewChecked {
  areas = input<Area[]>([]);
  presetLanes = input<DiagramLane[]>([]);
  diagramChanged = output<string>();

  readonly selectedNodeType = signal<DiagramNodeType>('task');
  readonly lanes = signal<DiagramLane[]>([]);
  readonly nodes = signal<DiagramNode[]>([]);
  readonly flows = signal<DiagramFlow[]>([]);
  readonly pendingConnectionFrom = signal<string | null>(null);

  private nodeCounter = 0;
  private flowCounter = 0;
  private geometryVersion = signal(0);

  readonly rows = signal<number[]>([1, 2, 3, 4, 5, 6, 7, 8]);
  readonly availableAreas = computed(() => {
    const laneIds = new Set(this.lanes().map(l => l.id));
    return this.areas().filter(a => a.id && !laneIds.has(a.id));
  });

  readonly gridTemplateColumns = computed(() => `repeat(${Math.max(this.lanes().length, 1)}, minmax(0, 1fr))`);

  readonly svgViewBox = computed(() => {
    this.geometryVersion();
    const host = this.canvasWrapRef()?.nativeElement;
    if (!host) return '0 0 1200 900';
    const w = Math.max(host.scrollWidth, 1200);
    const h = Math.max(host.scrollHeight, 900);
    return `0 0 ${w} ${h}`;
  });

  readonly flowLines = computed(() => {
    this.geometryVersion();
    const host = this.canvasWrapRef()?.nativeElement;
    if (!host) return [] as Array<{ id: string; x1: number; y1: number; x2: number; y2: number; label?: string }>;

    const hostRect = host.getBoundingClientRect();

    return this.flows().map(flow => {
      const fromEl = host.querySelector(`[data-node-id="${flow.from}"]`) as HTMLElement | null;
      const toEl = host.querySelector(`[data-node-id="${flow.to}"]`) as HTMLElement | null;
      if (!fromEl || !toEl) {
        return null;
      }

      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();

      return {
        id: flow.id,
        x1: a.left - hostRect.left + a.width / 2 + host.scrollLeft,
        y1: a.top - hostRect.top + a.height / 2 + host.scrollTop,
        x2: b.left - hostRect.left + b.width / 2 + host.scrollLeft,
        y2: b.top - hostRect.top + b.height / 2 + host.scrollTop,
        label: flow.label
      };
    }).filter(Boolean) as Array<{ id: string; x1: number; y1: number; x2: number; y2: number; label?: string }>;
  });

  readonly canvasWrapRef = viewChild<ElementRef<HTMLElement>>('canvasWrap');
  constructor() {
    effect(() => {
      const presets = this.presetLanes();
      const presetIds = new Set(presets.map(p => p.id));

      this.lanes.set([...presets]);
      this.nodes.update(nodes => nodes.filter(n => presetIds.has(n.laneId)));
      this.flows.update(flows => {
        const validNodeIds = new Set(this.nodes().map(n => n.id));
        return flows.filter(f => validNodeIds.has(f.from) && validNodeIds.has(f.to));
      });
      this.emitDiagram();
    });
  }

  ngAfterViewChecked(): void {
    this.geometryVersion.update(v => v + 1);
  }

  addLane(area: Area) {
    if (!area.id) return;
    const exists = this.lanes().some(l => l.id === area.id);
    if (exists) return;

    this.lanes.update(list => [...list, { id: area.id!, title: area.nombre }]);
    this.emitDiagram();
  }

  addNode(laneId: string, row: number) {
    const already = this.nodes().some(n => n.laneId === laneId && n.row === row);
    if (already) return;

    this.nodeCounter += 1;
    const type = this.selectedNodeType();

    const newNode: DiagramNode = {
      id: `node_${this.nodeCounter}`,
      laneId,
      row,
      type,
      label: this.defaultNodeLabel(type),
      subLabel: type === 'gateway' ? 'Condición' : ''
    };

    this.nodes.update(list => [...list, newNode]);
    this.emitDiagram();
  }

  onNodeClick(node: DiagramNode, event: MouseEvent) {
    event.stopPropagation();

    const from = this.pendingConnectionFrom();
    if (!from) {
      this.pendingConnectionFrom.set(node.id);
      return;
    }

    if (from === node.id) {
      this.pendingConnectionFrom.set(null);
      return;
    }

    const duplicate = this.flows().some(f => f.from === from && f.to === node.id);
    if (!duplicate) {
      this.flowCounter += 1;
      this.flows.update(list => [...list, { id: `flow_${this.flowCounter}`, from, to: node.id }]);
      this.emitDiagram();
    }

    this.pendingConnectionFrom.set(null);
  }

  clearSelection() {
    this.pendingConnectionFrom.set(null);
  }

  nodesByCell(laneId: string, row: number) {
    return this.nodes().filter(node => node.laneId === laneId && node.row === row);
  }

  private defaultNodeLabel(type: DiagramNodeType): string {
    if (type === 'task') return 'Tarea';
    if (type === 'gateway') return 'Decisión';
    return 'Evento';
  }

  private emitDiagram() {
    const state: SwimlaneDiagramState = {
      lanes: this.lanes(),
      nodes: this.nodes(),
      flows: this.flows()
    };
    this.diagramChanged.emit(JSON.stringify(state));
  }
}







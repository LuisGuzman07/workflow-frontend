import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { dia, shapes } from '@joint/core';
import { Area } from '../../../core/models/area.model';
import {
  DiagramFlow,
  DiagramLane,
  DiagramNode,
  DiagramNodeType,
  SwimlaneDiagramState
} from './swimlane-diagram.model';

type Selection =
  | { kind: 'node'; id: string }
  | { kind: 'flow'; id: string }
  | null;

const PAPER_WIDTH = 1360;
const PAPER_HEIGHT = 650;
const POOL_X = 70;
const POOL_Y = 70;
const POOL_WIDTH = 1160;
const HEADER_HEIGHT = 42;
const LANE_HEIGHT = 150;
const LANE_LABEL_WIDTH = 44;
const NODE_START_X = POOL_X + LANE_LABEL_WIDTH + 95;
const NODE_GAP_X = 170;
const PAPER_SCALE = 0.78;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.15;
const SCALE_STEP = 0.07;

@Component({
  selector: 'app-swimlane-diagram',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="uml-designer">
      <aside class="palette">
        <h4>Estructura</h4>
        <button type="button" class="tool structure" (click)="resetPool()">Pool Horizontal</button>

        <div class="lane-list">
          @for (area of availableAreas(); track area.id) {
            <button type="button" class="add-lane" (click)="addLane(area)">+ {{ area.nombre }}</button>
          }
          @for (lane of lanes(); track lane.id) {
            <button
              type="button"
              class="lane-tool"
              [class.active]="selectedLaneId() === lane.id"
              (click)="selectedLaneId.set(lane.id)"
            >
              <span class="lane-label-text">{{ lane.title }}</span>
              <span class="delete-lane-btn" (click)="removeLane(lane.id, $event)">×</span>
            </button>
          }
        </div>

        <h4>Eventos</h4>
        <div class="two-col">
          <button type="button" class="tool" (click)="addNode('start')">
            <span class="tool-icon"><span class="dot start"></span></span>
            <span class="tool-label">Inicio</span>
          </button>
          <button type="button" class="tool" (click)="addNode('end')">
            <span class="tool-icon"><span class="dot end"></span></span>
            <span class="tool-label">Fin</span>
          </button>
        </div>

        <h4>Actividades</h4>
        <div class="two-col">
          <button type="button" class="tool" (click)="addNode('task')">
            <span class="tool-label">Accion</span>
          </button>
          <button type="button" class="tool" (click)="addNode('event')">
            <span class="tool-label">Objeto</span>
          </button>
        </div>

        <h4>Gateways</h4>
        <div class="two-col">
          <button type="button" class="tool" (click)="addNode('gateway')">
            <span class="tool-icon"><span class="diamond"></span></span>
            <span class="tool-label">Decision</span>
          </button>
          <button type="button" class="tool" (click)="addNode('fork')">
            <span class="tool-icon"><span class="bar"></span></span>
            <span class="tool-label">Fork</span>
          </button>
        </div>
      </aside>

      <section class="workbench">
        <div class="toolbar">
          <button type="button" title="Deshacer" disabled>Undo</button>
          <button type="button" title="Rehacer" disabled>Redo</button>
          <span class="divider"></span>
          <button type="button" title="Alejar" (click)="zoomOut()">-</button>
          <button type="button" title="Acercar" (click)="zoomIn()">+</button>
          <span class="zoom-indicator">{{ zoomPercent() }}%</span>
          <span class="divider"></span>
          <button type="button" title="Conectar seleccion" [class.active]="connectMode()" (click)="toggleConnectMode()">Link</button>
          <button type="button" title="Eliminar seleccion" (click)="deleteSelected()">Del</button>
          <span class="divider"></span>
          <button type="button" title="Ajustar vista" (click)="fitToContent()">Fit</button>
        </div>

        <div class="paper-shell" #paperShell>
          @if (lanes().length === 0) {
            <div class="empty-canvas">Selecciona areas participantes para iniciar el diagrama.</div>
          }
          <div class="paper-host" #paperHost></div>
        </div>
      </section>

      <aside class="inspector">
        @if (selectedNode(); as node) {
          <h4>Propiedades</h4>
          <label>
            Nombre
            <input [value]="node.label" (input)="updateSelectedNode('label', $any($event.target).value)" />
          </label>
          <label>
            Detalle
            <input [value]="node.subLabel || ''" (input)="updateSelectedNode('subLabel', $any($event.target).value)" />
          </label>
          <label>
            Carril
            <select [value]="node.laneId" (change)="moveSelectedNodeToLane($any($event.target).value)">
              @for (lane of lanes(); track lane.id) {
                <option [value]="lane.id">{{ lane.title }}</option>
              }
            </select>
          </label>
        } @else if (selectedFlow(); as flow) {
          <h4>Transicion</h4>
          <label>
            Etiqueta
            <input [value]="flow.label || ''" (input)="updateSelectedFlowLabel($any($event.target).value)" />
          </label>
        } @else {
          <p>Selecciona un nodo o transicion para editar.</p>
        }
      </aside>
    </div>
  `,
  styles: [`
    .uml-designer{display:grid;grid-template-columns:196px minmax(760px,1fr) 210px;min-height:620px;border:1px solid #d7dde7;border-radius:8px;overflow:hidden;background:#f6f8fb}
    .palette,.inspector{background:#f7f9fc;padding:12px;border-color:#dfe6ef}.palette{border-right:1px solid #dfe6ef}.inspector{border-left:1px solid #dfe6ef;color:#7689a2;font-size:12px}
    h4{margin:0 0 8px;color:#253044;font-size:17px;font-weight:800}.palette h4:not(:first-child){margin-top:16px}
    .tool,.lane-tool{width:100%;min-height:34px;border:2px solid #2c2f36;border-radius:10px;background:#fff;color:#18202c;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;padding:6px 8px}
    .tool.structure{min-height:48px;border-color:#9aaec8;border-radius:0;background:#e8eef6;font-size:13px}.lane-list{display:grid;gap:7px;margin:10px 0}.lane-tool{min-height:42px;border:1px solid #b8c7da;border-radius:6px;font-size:12px;font-weight:600;display:flex;justify-content:space-between;align-items:center;padding:0 10px}.lane-label-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-grow:1;text-align:left}.delete-lane-btn{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;color:#7689a2;font-size:16px;font-weight:bold;cursor:pointer;transition:all .2s;margin-left:6px;flex-shrink:0}.delete-lane-btn:hover{background:#fee2e2;color:#ef4444}.lane-tool.active{border-color:#2f74ff;background:#eaf1ff;color:#164ab5}.add-lane{width:100%;min-height:34px;border:1px dashed #8aa6c9;border-radius:0;background:#f4f8ff;color:#31598a;font-size:12px;font-weight:800}
    .two-col{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tool-icon{width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 24px}.tool-label{display:inline-flex;align-items:center;justify-content:center;line-height:1.1;text-align:center}.dot{width:18px;height:18px;border-radius:50%;display:inline-block}.dot.start{background:#4caf50;border:2px solid #2f3c46}.dot.end{background:#ff493f;border:2px solid #2f3c46}.diamond{width:18px;height:18px;border:2px solid #2c2f36;transform:rotate(45deg)}.bar{width:24px;height:5px;background:#2c2f36}
    .workbench{min-width:0;display:grid;grid-template-rows:44px 1fr;background:#eef3f8}.toolbar{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0 10px;background:#fff;border-bottom:1px solid #dfe6ef}
    .toolbar button{min-width:34px;height:28px;border:1px solid #d6e0ee;border-radius:5px;background:#fff;color:#58708d;font-size:11px;font-weight:700;padding:0 8px}.toolbar button.active{background:#eaf1ff;border-color:#4b86ff;color:#1d58c9}.divider{width:1px;height:24px;background:#dfe6ef}.zoom-indicator{min-width:44px;text-align:center;color:#58708d;font-size:11px;font-weight:800}
    .paper-shell{position:relative;overflow:auto;background:#f9fcff}.paper-shell:before{content:"";position:absolute;inset:0;background-image:radial-gradient(#dbe6f1 1px,transparent 1px);background-size:12px 12px;pointer-events:none}
    .paper-host{position:relative;width:1360px;height:760px;z-index:1;transform-origin:0 0}.empty-canvas{position:absolute;inset:0;display:grid;place-items:center;color:#6e819b;font-weight:600;z-index:2}
    .inspector h4{font-size:15px;color:#253044}.inspector label{display:grid;gap:5px;margin-bottom:10px;color:#53677f;font-weight:700}.inspector input,.inspector select{border:1px solid #cbd6e4;border-radius:6px;padding:7px;background:#fff;color:#253044}
    @media(max-width:1100px){.uml-designer{grid-template-columns:176px minmax(520px,1fr)}.inspector{display:none}}
  `]
})
export class DiagramComponent implements AfterViewInit, OnDestroy {
  areas = input<Area[]>([]);
  diagramTitle = input<string>('Diagrama de actividades');
  presetLanes = input<DiagramLane[]>([]);
  presetDiagram = input<SwimlaneDiagramState | null>(null);
  diagramChanged = output<string>();

  readonly lanes = signal<DiagramLane[]>([]);
  readonly nodes = signal<DiagramNode[]>([]);
  readonly flows = signal<DiagramFlow[]>([]);
  readonly selectedLaneId = signal('');
  readonly selection = signal<Selection>(null);
  readonly connectMode = signal(false);
  readonly pendingConnectionFrom = signal<string | null>(null);
  readonly zoomScale = signal(PAPER_SCALE);
  readonly availableAreas = computed(() => {
    const laneIds = new Set(this.lanes().map(lane => lane.id));
    return this.areas().filter(area => area.id && !laneIds.has(area.id));
  });
  readonly selectedNode = computed(() => {
    const selected = this.selection();
    return selected?.kind === 'node' ? this.nodes().find(node => node.id === selected.id) || null : null;
  });
  readonly selectedFlow = computed(() => {
    const selected = this.selection();
    return selected?.kind === 'flow' ? this.flows().find(flow => flow.id === selected.id) || null : null;
  });
  readonly zoomPercent = computed(() => Math.round(this.zoomScale() * 100));

  private readonly paperHost = viewChild<ElementRef<HTMLElement>>('paperHost');
  private readonly paperShell = viewChild<ElementRef<HTMLElement>>('paperShell');
  private graph?: dia.Graph;
  private paper?: dia.Paper;
  private nodeCounter = 0;
  private flowCounter = 0;
  private rendering = false;
  private loadedPresetKey = '';
  private readonly nodeCells = new Map<string, dia.Element>();
  private readonly flowCells = new Map<string, dia.Link>();

  constructor() {
    effect(() => {
      const preset = this.presetDiagram();
      const presets = this.presetLanes();

      untracked(() => {
        if (preset?.lanes?.length) {
          const presetKey = JSON.stringify(preset);
          if (presetKey === this.loadedPresetKey) return;

          this.loadedPresetKey = presetKey;
          const lanes = [...preset.lanes];
          const nodes = this.normalizeNodes(preset.nodes || [], lanes);
          const flows = this.normalizeFlows(preset.flows || [], nodes);
          this.lanes.set(lanes);
          this.nodes.set(nodes);
          this.flows.set(flows);
          this.nodeCounter = this.maxNumericSuffix(nodes.map(node => node.id), 'node_');
          this.flowCounter = this.maxNumericSuffix(flows.map(flow => flow.id), 'flow_');
          this.selectedLaneId.set(lanes[0]?.id || '');
          this.renderDiagram();
          this.emitDiagram();
          return;
        }

        if (presets.length > 0) {
          const presetIds = new Set(presets.map(lane => lane.id));
          const nodes = this.normalizeNodes(this.nodes().filter(node => presetIds.has(node.laneId)), presets);
          const nodeIds = new Set(nodes.map(node => node.id));
          const flows = this.flows().filter(flow => nodeIds.has(flow.from) && nodeIds.has(flow.to));
          this.lanes.set([...presets]);
          this.selectedLaneId.update(current => presetIds.has(current) ? current : presets[0]?.id || '');
          this.nodes.set(nodes);
          this.flows.set(flows);
          this.renderDiagram();
          this.emitDiagram();
        }
      });
    });

    effect(() => {
      this.diagramTitle();
      untracked(() => this.renderDiagram());
    });
  }

  ngAfterViewInit(): void {
    const host = this.paperHost()?.nativeElement;
    if (!host) return;

    this.graph = new dia.Graph({}, { cellNamespace: shapes });
    this.paper = new dia.Paper({
      el: host,
      model: this.graph,
      cellViewNamespace: shapes,
      width: PAPER_WIDTH,
      height: PAPER_HEIGHT,
      gridSize: 10,
      drawGrid: false,
      background: { color: 'transparent' },
      defaultLink: () => this.createLink(),
      linkPinning: false,
      validateConnection: (sourceView, _sourceMagnet, targetView) => {
        const sourceId = String(sourceView.model.get('nodeId') || '');
        const targetId = String(targetView.model.get('nodeId') || '');
        return !!sourceId && !!targetId && sourceId !== targetId;
      },
      interactive: (cellView) => cellView.model.get('locked') ? false : true
    });

    this.paper.on('element:pointerclick', (view: dia.ElementView) => this.onElementSelected(view.model));
    this.paper.on('element:pointermove', () => this.persistGeometry());
    this.paper.on('link:pointerclick', (view: dia.LinkView) => this.selectFlow(String(view.model.get('flowId'))));
    this.paper.on('cell:pointerup', () => this.persistGeometry());
    this.graph.on('change:target', (cell: dia.Cell) => this.persistJointLink(cell));
    this.graph.on('change:position change:size', () => this.persistGeometry());

    this.renderDiagram();
    this.applyZoom(true);
  }

  ngOnDestroy(): void {
    this.paper?.remove();
  }

  resetPool(): void {
    this.renderDiagram();
  }

  addLane(area: Area): void {
    if (!area.id) return;
    const exists = this.lanes().some(lane => lane.id === area.id);
    if (exists) return;

    this.lanes.update(lanes => [...lanes, { id: area.id!, title: area.nombre }]);
    this.selectedLaneId.set(area.id);
    this.renderDiagram();
    this.emitDiagram();
  }

  removeLane(laneId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.lanes.update(lanes => lanes.filter(l => l.id !== laneId));
    this.nodes.update(nodes => nodes.filter(node => node.laneId !== laneId));
    const nodeIds = new Set(this.nodes().map(node => node.id));
    this.flows.update(flows => flows.filter(flow => nodeIds.has(flow.from) && nodeIds.has(flow.to)));
    if (this.selectedLaneId() === laneId) {
      this.selectedLaneId.set(this.lanes()[0]?.id || '');
    }
    this.renderDiagram();
    this.emitDiagram();
  }

  addNode(type: DiagramNodeType): void {
    const laneId = this.selectedLaneId() || this.lanes()[0]?.id;
    if (!laneId) return;

    this.nodeCounter += 1;
    const sameLaneCount = this.nodes().filter(node => node.laneId === laneId).length;
    const position = this.nextNodePosition(laneId, sameLaneCount, type);
    const node: DiagramNode = {
      id: `node_${this.nodeCounter}`,
      type,
      laneId,
      row: sameLaneCount + 1,
      label: this.defaultNodeLabel(type),
      subLabel: type === 'gateway' ? 'Condicion' : '',
      x: position.x,
      y: position.y,
      width: position.width,
      height: position.height
    };

    this.nodes.update(nodes => [...nodes, node]);
    this.renderDiagram();
    this.selection.set({ kind: 'node', id: node.id });
    this.emitDiagram();
  }

  toggleConnectMode(): void {
    this.connectMode.update(value => !value);
    this.pendingConnectionFrom.set(null);
  }

  deleteSelected(): void {
    const selected = this.selection();
    if (!selected) return;

    if (selected.kind === 'node') {
      this.nodes.update(nodes => nodes.filter(node => node.id !== selected.id));
      this.flows.update(flows => flows.filter(flow => flow.from !== selected.id && flow.to !== selected.id));
    } else {
      this.flows.update(flows => flows.filter(flow => flow.id !== selected.id));
    }

    this.selection.set(null);
    this.renderDiagram();
    this.emitDiagram();
  }

  fitToContent(): void {
    this.zoomScale.set(PAPER_SCALE);
    this.applyZoom(true);
  }

  zoomIn(): void {
    this.zoomScale.update(scale => Math.min(MAX_SCALE, +(scale + SCALE_STEP).toFixed(2)));
    this.applyZoom();
  }

  zoomOut(): void {
    this.zoomScale.update(scale => Math.max(MIN_SCALE, +(scale - SCALE_STEP).toFixed(2)));
    this.applyZoom();
  }

  updateSelectedNode(key: 'label' | 'subLabel', value: string): void {
    const node = this.selectedNode();
    if (!node) return;

    this.nodes.update(nodes => nodes.map(item => item.id === node.id ? { ...item, [key]: value } : item));
    this.updateNodeCell({ ...node, [key]: value });
    this.emitDiagram();
  }

  moveSelectedNodeToLane(laneId: string): void {
    const node = this.selectedNode();
    if (!node) return;

    this.nodes.update(nodes => nodes.map(item => {
      if (item.id !== node.id) return item;
      const size = this.nodeSize(item.type, item.width, item.height);
      const laneIndex = Math.max(this.lanes().findIndex(lane => lane.id === laneId), 0);
      const position = this.clampNodePositionToLane(
        item.x ?? this.fallbackPosition(item).x,
        this.laneTop(laneIndex) + (LANE_HEIGHT - size.height) / 2,
        size.width,
        size.height,
        laneId
      );
      return { ...item, laneId, x: position.x, y: position.y, width: size.width, height: size.height };
    }));
    this.renderDiagram();
    this.emitDiagram();
  }

  updateSelectedFlowLabel(label: string): void {
    const flow = this.selectedFlow();
    if (!flow) return;

    this.flows.update(flows => flows.map(item => item.id === flow.id ? { ...item, label } : item));
    const link = this.flowCells.get(flow.id);
    link?.labels(label ? [{ attrs: { text: { text: label } } }] : []);
    this.emitDiagram();
  }

  private onElementSelected(element: dia.Element): void {
    const nodeId = String(element.get('nodeId') || '');
    if (!nodeId) return;

    if (this.connectMode()) {
      const from = this.pendingConnectionFrom();
      if (!from) {
        this.pendingConnectionFrom.set(nodeId);
        this.selection.set({ kind: 'node', id: nodeId });
        return;
      }
      if (from !== nodeId) {
        this.createFlow(from, nodeId);
      }
      this.pendingConnectionFrom.set(null);
      return;
    }

    this.selection.set({ kind: 'node', id: nodeId });
  }

  private createFlow(from: string, to: string): void {
    const duplicated = this.flows().some(flow => flow.from === from && flow.to === to);
    if (duplicated) return;

    this.flowCounter += 1;
    const flow = { id: `flow_${this.flowCounter}`, from, to };
    this.flows.update(flows => [...flows, flow]);
    this.renderDiagram();
    this.selection.set({ kind: 'flow', id: flow.id });
    this.emitDiagram();
  }

  private persistJointLink(cell: dia.Cell): void {
    if (this.rendering || !cell.isLink()) return;

    const link = cell as dia.Link;
    if (link.get('flowId')) return;

    const sourceId = this.nodeIdFromCellId(String(link.source()?.id || ''));
    const targetId = this.nodeIdFromCellId(String(link.target()?.id || ''));

    if (!sourceId || !targetId || sourceId === targetId) {
      link.remove();
      return;
    }

    const duplicated = this.flows().some(flow => flow.from === sourceId && flow.to === targetId);
    if (duplicated) {
      link.remove();
      return;
    }

    this.flowCounter += 1;
    const flow = { id: `flow_${this.flowCounter}`, from: sourceId, to: targetId };
    link.set('flowId', flow.id);
    this.flowCells.set(flow.id, link);
    this.flows.update(flows => [...flows, flow]);
    this.selection.set({ kind: 'flow', id: flow.id });
    this.emitDiagram();
  }

  private renderDiagram(): void {
    if (!this.graph || !this.paper) return;

    this.rendering = true;
    this.graph.clear();
    this.nodeCells.clear();
    this.flowCells.clear();
    this.renderSwimlanes();
    const currentLanes = this.lanes();
    this.nodes().forEach(node => this.graph?.addCell(this.createNodeCell(node, currentLanes)));
    this.flows().forEach(flow => this.graph?.addCell(this.createFlowCell(flow)));
    this.applyZoom();
    this.rendering = false;
  }

  private renderSwimlanes(): void {
    const graph = this.graph;
    if (!graph || this.lanes().length === 0) return;

    const totalHeight = HEADER_HEIGHT + this.lanes().length * LANE_HEIGHT;

    graph.addCell(this.lockedRect(POOL_X, POOL_Y, POOL_WIDTH, HEADER_HEIGHT, '#dfe7f1', '#9db2cc', this.diagramTitle().trim() || 'Diagrama de actividades'));
    graph.addCell(this.lockedRect(POOL_X, POOL_Y + HEADER_HEIGHT, POOL_WIDTH, totalHeight - HEADER_HEIGHT, '#ffffff', '#1f2933', ''));

    this.lanes().forEach((lane, index) => {
      const laneY = this.laneTop(index);
      graph.addCell(this.lockedRect(POOL_X, laneY, POOL_WIDTH, LANE_HEIGHT, 'transparent', '#1f2933', ''));
      graph.addCell(this.lockedRect(POOL_X, laneY, LANE_LABEL_WIDTH, LANE_HEIGHT, '#eef4fb', '#b5c7dc', ''));
      graph.addCell(this.laneLabel(lane.title, POOL_X, laneY, LANE_LABEL_WIDTH, LANE_HEIGHT));
    });
  }

  private createNodeCell(node: DiagramNode, lanes: DiagramLane[] = this.lanes()): dia.Element {
    const element = this.makeNodeShape(node, lanes);
    element.set('nodeId', node.id);
    element.set('workflowKind', 'node');
    this.nodeCells.set(node.id, element);
    return element;
  }

  private makeNodeShape(node: DiagramNode, lanes: DiagramLane[] = this.lanes()): dia.Element {
    const fallback = this.fallbackPosition(node, lanes);
    const x = node.x ?? fallback.x;
    const y = node.y ?? fallback.y;

    if (node.type === 'start' || node.type === 'end') {
      const circle = new shapes.standard.Circle();
      circle.position(x, y);
      circle.resize(42, 42);
      circle.attr({
        body: { fill: node.type === 'start' ? '#48b84f' : '#ff493f', stroke: '#2f3a44', strokeWidth: 3, magnet: true, cursor: 'crosshair' },
        label: { text: node.label, fill: '#111827', fontSize: 12, fontWeight: 700, y: 58 }
      });
      return circle;
    }

    if (node.type === 'gateway') {
      const diamond = new shapes.standard.Polygon();
      diamond.position(x, y);
      diamond.resize(58, 58);
      diamond.attr({
        body: { refPoints: '50,0 100,50 50,100 0,50', fill: '#ffffff', stroke: '#2f3a44', strokeWidth: 2, magnet: true, cursor: 'crosshair' },
        label: { text: node.subLabel || node.label, fill: '#111827', fontSize: 11, fontWeight: 700, y: 75 }
      });
      return diamond;
    }

    if (node.type === 'fork' || node.type === 'join') {
      const bar = new shapes.standard.Rectangle();
      bar.position(x, y);
      bar.resize(72, 8);
      bar.attr({ body: { fill: '#2f3a44', stroke: '#2f3a44', magnet: true, cursor: 'crosshair' }, label: { text: '' } });
      return bar;
    }

    const rect = new shapes.standard.Rectangle();
    rect.position(x, y);
    rect.resize(node.width || 140, node.height || 54);
    rect.attr({
      body: { fill: '#ffffff', stroke: '#2f3a44', strokeWidth: 2, rx: 9, ry: 9, magnet: true, cursor: 'crosshair' },
      label: { text: node.label, fill: '#111827', fontSize: 12, fontWeight: 700, textWrap: { width: -12, height: -8 } }
    });
    return rect;
  }

  private createFlowCell(flow: DiagramFlow): dia.Link {
    const link = this.createLink();
    link.set('flowId', flow.id);
    link.source({ id: this.nodeCells.get(flow.from)?.id });
    link.target({ id: this.nodeCells.get(flow.to)?.id });
    if (flow.label) {
      link.labels([{ attrs: { text: { text: flow.label } } }]);
    }
    this.flowCells.set(flow.id, link);
    return link;
  }

  private createLink(): dia.Link {
    const link = new shapes.standard.Link();
    link.router('manhattan');
    link.connector('rounded');
    link.attr({
      line: {
        stroke: '#2f3a44',
        strokeWidth: 2,
        targetMarker: { type: 'path', d: 'M 10 -5 0 0 10 5 z', fill: '#2f3a44' }
      }
    });
    return link;
  }

  private lockedRect(x: number, y: number, width: number, height: number, fill: string, stroke: string, text: string): dia.Element {
    const rect = new shapes.standard.Rectangle();
    rect.position(x, y);
    rect.resize(width, height);
    rect.set('locked', true);
    rect.attr({
      body: { fill, stroke, strokeWidth: 1.5 },
      label: { text, fill: '#253044', fontSize: 13, fontWeight: 800 }
    });
    return rect;
  }

  private laneLabel(text: string, x: number, y: number, width: number, height: number): dia.Element {
    const label = new shapes.standard.Rectangle();
    label.position(x, y);
    label.resize(width, height);
    label.set('locked', true);
    label.attr({
      body: {
        fill: 'transparent',
        stroke: 'none'
      },
      label: {
        text,
        fill: '#16345f',
        fontSize: 12,
        fontWeight: 800,
        textAnchor: 'middle',
        textVerticalAnchor: 'middle',
        x: width / 2,
        y: height / 2,
        transform: `rotate(-90 ${width / 2} ${height / 2})`
      }
    });
    return label;
  }

  private persistGeometry(): void {
    if (this.rendering) return;

    this.nodes.update(nodes => nodes.map(node => {
      const cell = this.nodeCells.get(node.id);
      if (!cell) return node;
      const size = cell.size();
      const position = cell.position();
      const laneId = this.laneIdFromPosition(position.x, position.y, size.height, node.laneId);
      const clamped = this.clampNodePositionToLane(position.x, position.y, size.width, size.height, laneId);
      cell.position(clamped.x, clamped.y);

      return {
        ...node,
        laneId,
        x: clamped.x,
        y: clamped.y,
        width: size.width,
        height: size.height
      };
    }));
    this.emitDiagram();
  }

  private updateNodeCell(node: DiagramNode): void {
    const cell = this.nodeCells.get(node.id);
    if (!cell) return;

    if (node.type === 'gateway') {
      cell.attr('label/text', node.subLabel || node.label);
      return;
    }
    cell.attr('label/text', node.label);
  }

  private selectFlow(id: string): void {
    if (!id || id === 'undefined') return;
    this.selection.set({ kind: 'flow', id });
  }

  private defaultNodeLabel(type: DiagramNodeType): string {
    if (type === 'start') return 'Inicio';
    if (type === 'end') return 'Fin';
    if (type === 'gateway') return 'Decision';
    if (type === 'fork') return 'Fork';
    if (type === 'join') return 'Join';
    if (type === 'event') return 'Objeto';
    return 'Actividad';
  }

  private emitDiagram(): void {
    const state: SwimlaneDiagramState = {
      lanes: this.lanes(),
      nodes: this.nodes(),
      flows: this.flows()
    };
    this.diagramChanged.emit(JSON.stringify(state));
  }

  private normalizeNodes(nodes: DiagramNode[], lanes: DiagramLane[]): DiagramNode[] {
    const lanesById = new Set(lanes.map(lane => lane.id));
    const counters = new Map<string, number>();

    return nodes
      .filter(node => lanesById.has(node.laneId))
      .map(node => {
        const laneCount = counters.get(node.laneId) || 0;
        counters.set(node.laneId, laneCount + 1);

        if (this.hasValidGeometry(node, lanes)) {
          const size = this.nodeSize(node.type, node.width, node.height);
          const clamped = this.clampNodePositionToLane(node.x!, node.y!, size.width, size.height, node.laneId, lanes);
          return {
            ...node,
            x: clamped.x,
            y: clamped.y,
            width: size.width,
            height: size.height
          };
        }

        const position = this.nextNodePosition(node.laneId, Math.max((node.row || laneCount + 1) - 1, laneCount), node.type, lanes);
        return {
          ...node,
          x: position.x,
          y: position.y,
          width: position.width,
          height: position.height
        };
      });
  }

  private normalizeFlows(flows: DiagramFlow[], nodes: DiagramNode[]): DiagramFlow[] {
    const nodeIds = new Set(nodes.map(node => node.id));
    const seen = new Set<string>();

    return flows.filter(flow => {
      if (!nodeIds.has(flow.from) || !nodeIds.has(flow.to) || flow.from === flow.to) {
        return false;
      }
      const key = `${flow.from}->${flow.to}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  private hasValidGeometry(node: DiagramNode, lanes: DiagramLane[] = this.lanes()): boolean {
    if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      return false;
    }

    const laneIndex = lanes.findIndex(lane => lane.id === node.laneId);
    if (laneIndex < 0) {
      return false;
    }

    const laneTop = this.laneTop(laneIndex);
    const laneBottom = laneTop + LANE_HEIGHT;
    const size = this.nodeSize(node.type, node.width, node.height);
    return (node.x || 0) >= POOL_X + LANE_LABEL_WIDTH
      && (node.x || 0) <= POOL_X + POOL_WIDTH - size.width
      && (node.y || 0) >= laneTop
      && (node.y || 0) <= laneBottom - size.height;
  }

  private nextNodePosition(laneId: string, index: number, type: DiagramNodeType, lanes: DiagramLane[] = this.lanes()): { x: number; y: number; width: number; height: number } {
    const laneIndex = Math.max(lanes.findIndex(lane => lane.id === laneId), 0);
    const size = this.nodeSize(type);
    const maxColumns = Math.max(Math.floor((POOL_WIDTH - LANE_LABEL_WIDTH - 180) / NODE_GAP_X), 1);
    const column = index % maxColumns;
    const rowOffset = Math.floor(index / maxColumns) * 52;
    return {
      x: NODE_START_X + column * NODE_GAP_X,
      y: this.laneTop(laneIndex) + (LANE_HEIGHT - size.height) / 2 + rowOffset,
      width: size.width,
      height: size.height
    };
  }

  private fallbackPosition(node: DiagramNode, lanes: DiagramLane[] = this.lanes()): { x: number; y: number } {
    const index = Math.max((node.row || 1) - 1, 0);
    const position = this.nextNodePosition(node.laneId, index, node.type, lanes);
    return { x: position.x, y: position.y };
  }

  private nodeSize(type: DiagramNodeType, width?: number, height?: number): { width: number; height: number } {
    if (type === 'start' || type === 'end') return { width: width || 42, height: height || 42 };
    if (type === 'gateway') return { width: width || 58, height: height || 58 };
    if (type === 'fork' || type === 'join') return { width: width || 72, height: height || 8 };
    return { width: width || 140, height: height || 54 };
  }

  private laneTop(index: number): number {
    return POOL_Y + HEADER_HEIGHT + index * LANE_HEIGHT;
  }

  private laneIdFromPosition(x: number, y: number, height: number, fallbackLaneId: string): string {
    if (this.lanes().length === 0) {
      return fallbackLaneId;
    }

    const centerY = y + height / 2;
    const laneIndex = Math.min(
      Math.max(Math.floor((centerY - (POOL_Y + HEADER_HEIGHT)) / LANE_HEIGHT), 0),
      this.lanes().length - 1
    );

    return this.lanes()[laneIndex]?.id || fallbackLaneId;
  }

  private clampNodePositionToLane(
    x: number,
    y: number,
    width: number,
    height: number,
    laneId: string,
    lanes: DiagramLane[] = this.lanes()
  ): { x: number; y: number } {
    const laneIndex = Math.max(lanes.findIndex(lane => lane.id === laneId), 0);
    const laneTop = this.laneTop(laneIndex);
    const laneBottom = laneTop + LANE_HEIGHT;
    const minX = POOL_X + LANE_LABEL_WIDTH + 10;
    const maxX = POOL_X + POOL_WIDTH - width - 10;
    const minY = laneTop + 8;
    const maxY = laneBottom - height - 8;

    return {
      x: Math.min(Math.max(x, minX), Math.max(minX, maxX)),
      y: Math.min(Math.max(y, minY), Math.max(minY, maxY))
    };
  }

  private maxNumericSuffix(ids: string[], prefix: string): number {
    return ids.reduce((max, id) => {
      const value = Number(id.replace(prefix, ''));
      return Number.isFinite(value) ? Math.max(max, value) : max;
    }, ids.length);
  }

  private nodeIdFromCellId(cellId: string): string | null {
    for (const [nodeId, cell] of this.nodeCells.entries()) {
      if (String(cell.id) === cellId) {
        return nodeId;
      }
    }
    return null;
  }

  private applyZoom(resetScroll = false): void {
    this.paper?.scale(this.zoomScale());
    if (!resetScroll) {
      return;
    }

    const host = this.paperShell()?.nativeElement;
    if (!host) {
      return;
    }

    host.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }
}

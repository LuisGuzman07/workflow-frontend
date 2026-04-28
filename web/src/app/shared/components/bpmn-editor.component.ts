import { Component, input, output, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import BpmnModeler from 'bpmn-js/lib/Modeler';
import { Area } from '../../core/models/area.model';

@Component({
  selector: 'app-bpmn-editor',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bpmn-editor-container">
      <div class="bpmn-toolbar">
        <div class="toolbar-section">
          <h4>Areas disponibles</h4>
          <div class="areas-list">
            @for (area of areas(); track area.id) {
              <div
                class="area-item"
                [attr.data-area-id]="area.id"
                draggable="true"
                (click)="agregarAreaAlLienzo(area)"
                (dragstart)="onAreaDragStart($event, area)"
              >
                <span class="area-lane-label">{{ area.nombre }}</span>
                <small>{{ area.descripcion }}</small>
              </div>
            }
          </div>
        </div>
        <div class="toolbar-info">
          <p><strong>Instrucciones:</strong></p>
          <ul>
            <li>Arrastra las áreas de la izquierda para crear calles</li>
            <li>Haz doble clic para crear tareas/eventos en cada área</li>
            <li>Usa las herramientas del editor para conectar elementos</li>
          </ul>
        </div>
      </div>

      <div
        #modelerContainer
        class="bpmn-modeler"
        (dragover)="onCanvasDragOver($event)"
        (drop)="onCanvasDrop($event)"
      ></div>
    </div>
  `,
  styles: [`
    .bpmn-editor-container {
      display: flex;
      height: 600px;
      gap: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      overflow: hidden;
    }

    .bpmn-toolbar {
      width: 220px;
      background: #f8f9fa;
      border-right: 1px solid #dee2e6;
      overflow-y: auto;
      padding: 15px;
    }

    .toolbar-section h4 {
      margin: 0 0 10px 0;
      font-size: 14px;
      color: #495057;
    }

    .areas-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 20px;
    }

    .area-item {
      padding: 10px;
      background: white;
      border: 2px solid #0d6efd;
      border-radius: 4px;
      cursor: move;
      user-select: none;
      transition: all 0.2s;
    }

    .area-item:hover {
      background: #e7f1ff;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .area-lane-label {
      display: block;
      font-weight: 600;
      color: #0d6efd;
      font-size: 13px;
    }

    .area-item small {
      color: #6c757d;
      font-size: 12px;
    }

    .toolbar-info {
      padding: 15px;
      background: white;
      border: 1px solid #dee2e6;
      border-radius: 4px;
      font-size: 12px;
    }

    .toolbar-info p {
      margin: 0 0 8px 0;
      font-weight: 600;
    }

    .toolbar-info ul {
      margin: 0;
      padding-left: 16px;
      font-size: 11px;
    }

    .toolbar-info li {
      margin-bottom: 6px;
      color: #6c757d;
    }

    .bpmn-modeler {
      flex: 1;
      position: relative;
      background: white;
    }

    :deep(.djs-container) {
      background-color: #ffffff;
    }
  `]
})
export class BpmnEditorComponent implements OnInit, OnDestroy {
  @ViewChild('modelerContainer') modelerContainer!: ElementRef<HTMLDivElement>;

  areas = input.required<Area[]>();
  diagramChanged = output<string>();

  private modeler: BpmnModeler | null = null;

  ngOnInit() {
    // El modeler será inicializado en ngAfterViewInit
  }

  ngAfterViewInit() {
    this.initModeler();
  }

  private initModeler() {
    const container = this.modelerContainer.nativeElement;
    
    this.modeler = new BpmnModeler({
      container: container,
      propertiesPanel: {
        parent: '#properties'
      },
      additionalModules: []
    });

    const defaultDiagram = this.getDefaultBpmnDiagram();
    
    (this.modeler as any).importXML(defaultDiagram, (err: any) => {
      if (err) {
        console.error('error rendering diagram', err);
      } else {
        this.bootstrapDefinedCanvas();
        this.attachModelChangeListener();
        this.emitDiagramChange();
      }
    });
  }

  private bootstrapDefinedCanvas() {
    const participant = this.ensureCollaborationParticipant();
    if (!participant || !this.modeler) return;

    const modeling = (this.modeler as any).get('modeling') as any;
    try {
      modeling.resizeShape(participant, { x: 160, y: 70, width: 980, height: 520 });
    } catch (e) {
      console.warn('No se pudo ajustar tamaño inicial del lienzo:', e);
    }
  }

  private attachModelChangeListener() {
    if (!this.modeler) return;

    const eventBus = (this.modeler as any).get('eventBus') as any;
    const self = this;

    ['shape.added', 'shape.changed', 'connection.added', 'connection.changed', 'shape.removed', 'connection.removed'].forEach(event => {
      eventBus.on(event, function() {
        self.emitDiagramChange();
      });
    });
  }

  private emitDiagramChange() {
    if (!this.modeler) return;

    (this.modeler as any).saveXML({ format: true }, (err: any, xml: any) => {
      if (!err) {
        this.diagramChanged.emit(xml);
      }
    });
  }

  private getDefaultBpmnDiagram(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
                  xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_1"
                  targetNamespace="http://bpmn.io/schema/bpmn"
                  exporter="workflow-app"
                  exporterVersion="1.0">
  <bpmn:collaboration id="Collaboration_1">
    <bpmn:participant id="Participant_1" processRef="Process_1" />
  </bpmn:collaboration>
  <bpmn:process id="Process_1" isExecutable="false" />
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Collaboration_1">
      <bpmndi:BPMNShape id="Participant_1_di" bpmnElement="Participant_1" isHorizontal="false">
        <dc:Bounds x="160" y="70" width="980" height="520" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
  }

  public getDiagram(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.modeler) {
        reject('Modeler not initialized');
        return;
      }

      (this.modeler as any).saveXML({ format: true }, (err: any, xml: any) => {
        if (err) {
          reject(err);
        } else {
          resolve(xml);
        }
      });
    });
  }

  public loadDiagram(xml: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.modeler) {
        reject('Modeler not initialized');
        return;
      }

      (this.modeler as any).importXML(xml, (err: any) => {
        if (err) {
          reject(err);
        } else {
          this.attachModelChangeListener();
          this.emitDiagramChange();
          resolve();
        }
      });
    });
  }

  onAreaDragStart(event: DragEvent, area: Area) {
    if (!event.dataTransfer) return;
    if (!area.id) return;
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('application/x-area-id', area.id);
  }

  onCanvasDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  onCanvasDrop(event: DragEvent) {
    event.preventDefault();
    const areaId = event.dataTransfer?.getData('application/x-area-id');
    if (!areaId) return;

    const area = this.areas().find(a => a.id === areaId);
    if (!area) return;

    this.agregarAreaAlLienzo(area);
  }

  private ensureCollaborationParticipant(): any | null {
    if (!this.modeler) return null;

    const canvas = (this.modeler as any).get('canvas') as any;
    const elementFactory = (this.modeler as any).get('elementFactory') as any;
    const modeling = (this.modeler as any).get('modeling') as any;
    const elementRegistry = (this.modeler as any).get('elementRegistry') as any;

    let participant = elementRegistry.filter((el: any) => el.type === 'bpmn:Participant')[0];
    if (participant) {
      this.forceVerticalParticipant(participant);
      return participant;
    }

    try {
      if (typeof modeling.makeCollaboration === 'function') {
        modeling.makeCollaboration();
        participant = elementRegistry.filter((el: any) => el.type === 'bpmn:Participant')[0];
        if (participant) {
          this.forceVerticalParticipant(participant);
          return participant;
        }
      }
    } catch (e) {
      console.warn('No se pudo convertir automáticamente a colaboración:', e);
    }

    const root = canvas.getRootElement();
    const participantShape = elementFactory.createParticipantShape();
    participant = modeling.createShape(participantShape, { x: 600, y: 250 }, root);
    this.forceVerticalParticipant(participant);
    return participant || null;
  }

  private forceVerticalParticipant(participant: any) {
    if (!participant?.di) return;
    try {
      participant.di.set('isHorizontal', false);
    } catch (e) {
      console.warn('No se pudo forzar orientación vertical del participant:', e);
    }
  }

  agregarAreaAlLienzo(area: Area) {
    if (!this.modeler) return;

    const modeling = (this.modeler as any).get('modeling') as any;
    const moddle = (this.modeler as any).get('moddle') as any;
    const elementRegistry = (this.modeler as any).get('elementRegistry') as any;
    const participant = this.ensureCollaborationParticipant();
    if (!participant) return;

    const existentes = elementRegistry
      .filter((el: any) => el.type === 'bpmn:Lane')
      .some((lane: any) => {
        const docs = lane.businessObject?.documentation || [];
        return docs.some((d: any) => d.text === `areaId:${area.id}`) || lane.businessObject?.name === area.nombre;
      });

    if (existentes) {
      return;
    }

    let lane = null as any;
    try {
      lane = modeling.addLane(participant, 'right');
    } catch (e) {
      console.warn('addLane falló, intentando splitLane como fallback:', e);
      try {
        modeling.splitLane(participant, 2);
        const lanes = participant.children.filter((c: any) => c.type === 'bpmn:Lane');
        lane = lanes[lanes.length - 1];
      } catch (e2) {
        console.error('No se pudo crear lane:', e2);
        return;
      }
    }

    if (!lane) return;

    modeling.updateProperties(lane, { name: area.nombre });
    modeling.updateLabel(lane, area.nombre);
    if (lane.businessObject) {
      lane.businessObject.documentation = [
        moddle.create('bpmn:Documentation', {
          text: `areaId:${area.id}`
        })
      ];
    }

    this.emitDiagramChange();
  }

  ngOnDestroy() {
    if (this.modeler) {
      this.modeler.destroy();
    }
  }
}



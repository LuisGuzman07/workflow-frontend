export type DiagramNodeType = 'task' | 'gateway' | 'event';

export interface DiagramLane {
  id: string;
  title: string;
}

export interface DiagramNode {
  id: string;
  type: DiagramNodeType;
  laneId: string;
  row: number;
  label: string;
  subLabel?: string;
}

export interface DiagramFlow {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface SwimlaneDiagramState {
  lanes: DiagramLane[];
  nodes: DiagramNode[];
  flows: DiagramFlow[];
}

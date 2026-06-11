export type DiagramNodeType = 'task' | 'gateway' | 'event' | 'start' | 'end' | 'fork' | 'join';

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
  x?: number;
  y?: number;
  width?: number;
  height?: number;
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

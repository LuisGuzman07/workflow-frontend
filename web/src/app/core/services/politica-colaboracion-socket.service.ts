import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export interface PoliticaSocketMessage {
  type: 'connected' | 'presence' | 'policy-updated' | 'collaborators-updated' | 'policy-deleted' | 'diagram-changed';
  policyId: string;
  actorUserId?: string;
  actor?: { id: string; nombre: string; correo: string; rolId: string; areaId: string };
  politica?: any;
  collaborators?: any;
  diagram?: string;
  onlineUsers?: Array<{ id: string; nombre: string; correo: string; rolId: string; areaId: string }>;
  timestamp?: string;
}

@Injectable({ providedIn: 'root' })
export class PoliticaColaboracionSocketService {
  private socket?: WebSocket;
  private readonly messagesSubject = new Subject<PoliticaSocketMessage>();

  get messages$(): Observable<PoliticaSocketMessage> {
    return this.messagesSubject.asObservable();
  }

  connect(policyId: string, userId: string): void {
    this.disconnect();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    this.socket = new WebSocket(`${protocol}//${host}/ws/politicas/${policyId}?userId=${encodeURIComponent(userId)}`);

    this.socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as PoliticaSocketMessage;
        this.messagesSubject.next(payload);
      } catch {
        // ignore malformed payloads
      }
    };

    this.socket.onclose = () => {
      this.socket = undefined;
    };
  }

  sendDiagramChange(policyId: string, diagram: string): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return;
    }

    this.socket.send(JSON.stringify({
      type: 'diagram-changed',
      policyId,
      diagram
    }));
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = undefined;
    }
  }
}

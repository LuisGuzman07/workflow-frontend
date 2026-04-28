import { Component, input } from '@angular/core';

@Component({
  selector: 'app-event-node',
  standalone: true,
  template: `
    <div class="event-node">
      <div class="event-label">{{ label() }}</div>
    </div>
  `,
  styles: [`
    .event-node {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      border: 3px solid #b96a93;
      background: #f7edf3;
      display: grid;
      place-items: center;
      padding: 10px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
      text-align: center;
    }

    .event-label {
      font-size: 17px;
      font-weight: 500;
      line-height: 1.1;
      color: #7d3f61;
    }
  `]
})
export class EventComponent {
  label = input.required<string>();
}

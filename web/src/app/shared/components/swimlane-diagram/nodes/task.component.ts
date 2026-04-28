import { Component, input } from '@angular/core';

@Component({
  selector: 'app-task-node',
  standalone: true,
  template: `
    <div class="task-node">
      <div class="task-label">{{ label() }}</div>
      @if (subLabel()) {
        <div class="task-sub">{{ subLabel() }}</div>
      }
    </div>
  `,
  styles: [`
    .task-node {
      min-width: 150px;
      max-width: 220px;
      min-height: 66px;
      border: 2px solid #6ea5b8;
      border-radius: 12px;
      background: #dff1f7;
      padding: 10px;
      display: grid;
      place-content: center;
      text-align: center;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .task-label {
      font-size: 18px;
      font-weight: 500;
      line-height: 1.15;
      color: #2f4a5a;
    }

    .task-sub {
      margin-top: 4px;
      font-size: 12px;
      color: #557284;
    }
  `]
})
export class TaskComponent {
  label = input.required<string>();
  subLabel = input<string>('');
}

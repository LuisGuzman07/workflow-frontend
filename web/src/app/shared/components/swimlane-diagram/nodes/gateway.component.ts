import { Component, input } from '@angular/core';

@Component({
  selector: 'app-gateway-node',
  standalone: true,
  template: `
    <div class="gateway-wrap">
      <div class="gateway-shape"></div>
      <div class="gateway-label">{{ label() }}</div>
      @if (subLabel()) {
        <div class="gateway-sub">{{ subLabel() }}</div>
      }
    </div>
  `,
  styles: [`
    .gateway-wrap {
      width: 180px;
      display: grid;
      justify-items: center;
      gap: 6px;
    }

    .gateway-shape {
      width: 76px;
      height: 76px;
      background: #e8ecf7;
      border: 2px solid #7e86d1;
      transform: rotate(45deg);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .gateway-label {
      margin-top: -60px;
      max-width: 160px;
      text-align: center;
      font-size: 17px;
      font-weight: 500;
      line-height: 1.1;
      color: #40488a;
      z-index: 1;
      pointer-events: none;
    }

    .gateway-sub {
      margin-top: 18px;
      max-width: 170px;
      text-align: center;
      font-size: 12px;
      color: #5f659a;
      z-index: 1;
      pointer-events: none;
    }
  `]
})
export class GatewayComponent {
  label = input.required<string>();
  subLabel = input<string>('');
}

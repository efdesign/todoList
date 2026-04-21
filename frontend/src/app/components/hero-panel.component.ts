import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-hero-panel',
  standalone: true,
  styleUrls: ['./hero-panel.component.css'],
  template: `
    <section class="hero">
      <div>
        <p class="eyebrow">
          {{ title() }}
          <span class="version-row">
            <span class="version">{{ version() }}</span>
            <span class="status-inline" [class.error]="!!error()">
              <span class="status-dot"></span>
              <span>{{ error() || 'Ready' }}</span>
            </span>
          </span>
        </p>
        <h1>One day, multiple lists.</h1>
      </div>
      <div class="hero-actions">
        <div class="runtime-grid" [class.hidden]="!frontendUrl() && !backendUrl()">
          <a class="runtime-item" [href]="frontendUrl()" target="_blank" rel="noreferrer" [class.hidden]="!frontendUrl()">
            <span class="runtime-label">Frontend</span>
            <span class="runtime-value">{{ frontendUrl() }}</span>
          </a>
          <a class="runtime-item" [href]="backendUrl()" target="_blank" rel="noreferrer" [class.hidden]="!backendUrl()">
            <span class="runtime-label">Backend</span>
            <span class="runtime-value">{{ backendUrl() }}</span>
          </a>
        </div>
        <button class="theme-toggle" type="button" data-testid="theme-toggle" (click)="toggleTheme.emit()">
          {{ theme() === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
      </div>
    </section>
  `
})
export class HeroPanelComponent {
  readonly title = input('');
  readonly version = input('');
  readonly error = input('');
  readonly backendUrl = input('');
  readonly frontendUrl = input('');
  readonly theme = input<'dark' | 'light'>('dark');
  readonly toggleTheme = output<void>();
}

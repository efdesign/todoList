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
        <h1>One day, one list.</h1>
        <p class="lede">Track tasks by day, sync to SQLite, and keep the app ready for local development.</p>
      </div>

      <div class="hero-actions">
        <button class="theme-toggle" type="button" (click)="toggleTheme.emit()">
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
    readonly theme = input<'dark' | 'light'>('dark');
    readonly toggleTheme = output<void>();
}

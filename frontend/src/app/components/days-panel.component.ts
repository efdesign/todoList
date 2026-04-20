import { Component, input, output } from '@angular/core';

type DaySummary = {
    day: string;
    total: number;
    completed: number;
};

@Component({
    selector: 'app-days-panel',
    standalone: true,
    styleUrls: ['./days-panel.component.css'],
    template: `
    <aside class="panel days">
      <div class="panel-head">
        <h2>Days</h2>
      </div>
      <button class="day" [class.active]="selectedDay() === today()" (click)="selectDay.emit(today())">
        <span>Today</span>
        <small>{{ formatDay()(today()) }}</small>
      </button>
      @for (day of days(); track day.day) {
        <button class="day" [class.active]="selectedDay() === day.day" (click)="selectDay.emit(day.day)">
          <span>{{ formatDay()(day.day) }}</span>
          <small>{{ day.completed }}/{{ day.total }}</small>
        </button>
      }
    </aside>
  `
})
export class DaysPanelComponent {
    readonly selectedDay = input<string | null>(null);
    readonly today = input('');
    readonly days = input<DaySummary[]>([]);
    readonly formatDay = input<(day: string) => string>((day) => day);
    readonly selectDay = output<string>();
}

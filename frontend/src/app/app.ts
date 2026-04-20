import { HttpClient } from '@angular/common/http';
import { Component, HostBinding, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Todo = {
  id: number;
  day: string;
  title: string;
  notes: string;
  done: boolean;
  created_at: string;
  updated_at: string;
};

type DaySummary = {
  day: string;
  total: number;
  completed: number;
};

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly http = inject(HttpClient);

  protected readonly apiBaseUrl = 'http://127.0.0.1:8000/api';
  protected readonly selectedDay = signal<string | null>(this.today());
  protected readonly title = signal('Daily todo');
  protected readonly version = signal('v0.1.3');
  protected readonly draftDay = signal(this.formatSwissDay(this.today()));
  protected readonly draftTitle = signal('');
  protected readonly draftNotes = signal('');
  protected readonly days = signal<DaySummary[]>([]);
  protected readonly todos = signal<Todo[]>([]);
  protected readonly allTodos = signal<Todo[]>([]);
  protected readonly hideCompleted = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly theme = signal<'dark' | 'light'>(this.loadTheme());

  @HostBinding('class.light') get isLightTheme(): boolean {
    return this.theme() === 'light';
  }

  @HostBinding('class.dark') get isDarkTheme(): boolean {
    return this.theme() === 'dark';
  }

  protected readonly selectedTodos = computed(() =>
    this.selectedDay()
      ? this.allTodos().filter((todo) => todo.day === this.selectedDay())
      : this.allTodos().filter((todo) => (this.hideCompleted() ? !todo.done : true))
  );

  protected readonly groupedTodos = computed(() => {
    const grouped = new Map<string, Todo[]>();
    const sourceTodos = this.hideCompleted() ? this.allTodos().filter((todo) => !todo.done) : this.allTodos();

    for (const todo of sourceTodos) {
      const items = grouped.get(todo.day) ?? [];
      items.push(todo);
      grouped.set(todo.day, items);
    }

    return Array.from(grouped.entries())
      .sort(([left], [right]) => right.localeCompare(left))
      .map(([day, items]) => ({
        day,
        items,
        doneCount: items.filter((item) => item.done).length
      }));
  });

  protected readonly overviewTitle = computed(() =>
    this.selectedDay() ? 'Task overview' : 'All tasks'
  );

  protected readonly selectedDayLabel = computed(() =>
    this.selectedDay() ? this.formatDay(this.selectedDay() as string) : 'All tasks'
  );

  protected readonly overviewCount = computed(() => this.allTodos().length);
  protected readonly visibleCount = computed(() =>
    this.selectedDay()
      ? this.selectedTodos().length
      : this.hideCompleted()
        ? this.allTodos().filter((todo) => !todo.done).length
        : this.allTodos().length
  );

  constructor() {
    effect(() => {
      this.loadData();
    });

    effect(() => {
      const theme = this.theme();
      document.documentElement.style.colorScheme = theme;
      localStorage.setItem('daily-todo-theme', theme);
    });
  }

  protected addTodo(): void {
    const title = this.draftTitle().trim();
    if (!title) {
      return;
    }
    const day = this.parseSwissDay(this.draftDay());
    if (!day) {
      this.error.set('Use a Swiss date format like 20.04.2026.');
      return;
    }

    this.busy.set(true);
    this.http
      .post<Todo>(`${this.apiBaseUrl}/todos`, {
        day,
        title,
        notes: this.draftNotes()
      })
      .subscribe({
        next: () => {
          this.draftTitle.set('');
          this.draftNotes.set('');
          this.selectDay(day);
        },
        error: () => this.error.set('Unable to save todo.'),
        complete: () => this.busy.set(false)
      });
  }

  protected selectDay(day: string): void {
    this.selectedDay.update((current) => (current === day ? null : day));
    this.draftDay.set(this.formatSwissDay(day));
  }

  protected toggle(todo: Todo): void {
    this.http.patch<Todo>(`${this.apiBaseUrl}/todos/${todo.id}`, { done: !todo.done }).subscribe({
      next: () => this.loadData(),
      error: () => this.error.set('Unable to update todo.')
    });
  }

  protected remove(todo: Todo): void {
    this.http.delete<void>(`${this.apiBaseUrl}/todos/${todo.id}`).subscribe({
      next: () => this.loadData(),
      error: () => this.error.set('Unable to delete todo.')
    });
  }

  protected toggleCompletedVisibility(): void {
    this.hideCompleted.update((current) => !current);
  }

  protected today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  protected formatDay(day: string): string {
    const [year, month, date] = day.split('-');
    return `${date}.${month}.${year}`;
  }

  protected formatSwissDay(day: string): string {
    return this.formatDay(day);
  }

  protected draftDayChange(value: string): void {
    this.draftDay.set(value);
  }

  protected swissDayPlaceholder(): string {
    return 'TT.MM.JJJJ';
  }

  private parseSwissDay(value: string): string | null {
    const match = value.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!match) {
      return null;
    }
    const [, date, month, year] = match;
    return `${year}-${month}-${date}`;
  }

  protected toggleTheme(): void {
    this.theme.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  private loadTheme(): 'dark' | 'light' {
    const savedTheme = localStorage.getItem('daily-todo-theme');
    return savedTheme === 'light' ? 'light' : 'dark';
  }

  private loadData(): void {
    this.error.set('');

    this.http.get<DaySummary[]>(`${this.apiBaseUrl}/days`).subscribe({
      next: (days) => this.days.set(days),
      error: () => this.error.set('Backend is not available yet.')
    });

    this.http.get<Todo[]>(`${this.apiBaseUrl}/todos`).subscribe({
      next: (todos) => {
        this.todos.set(todos);
        this.allTodos.set(todos);
      },
      error: () => this.error.set('Backend is not available yet.')
    });
  }
}

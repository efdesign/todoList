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
  protected readonly selectedDay = signal(this.today());
  protected readonly title = signal('Daily todo');
  protected readonly version = signal('v0.1.3');
  protected readonly draftTitle = signal('');
  protected readonly draftNotes = signal('');
  protected readonly days = signal<DaySummary[]>([]);
  protected readonly todos = signal<Todo[]>([]);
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
    this.todos().filter((todo) => todo.day === this.selectedDay())
  );

  constructor() {
    effect(() => {
      this.loadDay(this.selectedDay());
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

    this.busy.set(true);
    this.http
      .post<Todo>(`${this.apiBaseUrl}/todos`, {
        day: this.selectedDay(),
        title,
        notes: this.draftNotes()
      })
      .subscribe({
        next: () => {
          this.draftTitle.set('');
          this.draftNotes.set('');
          this.loadDay(this.selectedDay());
        },
        error: () => this.error.set('Unable to save todo.'),
        complete: () => this.busy.set(false)
      });
  }

  protected selectDay(day: string): void {
    this.selectedDay.set(day);
  }

  protected toggle(todo: Todo): void {
    this.http.patch<Todo>(`${this.apiBaseUrl}/todos/${todo.id}`, { done: !todo.done }).subscribe({
      next: () => this.loadDay(this.selectedDay()),
      error: () => this.error.set('Unable to update todo.')
    });
  }

  protected remove(todo: Todo): void {
    this.http.delete<void>(`${this.apiBaseUrl}/todos/${todo.id}`).subscribe({
      next: () => this.loadDay(this.selectedDay()),
      error: () => this.error.set('Unable to delete todo.')
    });
  }

  protected today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  protected formatDay(day: string): string {
    const [year, month, date] = day.split('-');
    return `${date}.${month}.${year}`;
  }

  protected toggleTheme(): void {
    this.theme.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  private loadTheme(): 'dark' | 'light' {
    const savedTheme = localStorage.getItem('daily-todo-theme');
    return savedTheme === 'light' ? 'light' : 'dark';
  }

  private loadDay(day: string): void {
    this.error.set('');

    this.http.get<DaySummary[]>(`${this.apiBaseUrl}/days`).subscribe({
      next: (days) => this.days.set(days),
      error: () => this.error.set('Backend is not available yet.')
    });

    this.http.get<Todo[]>(`${this.apiBaseUrl}/todos`, { params: { day } }).subscribe({
      next: (todos) => this.todos.set(todos),
      error: () => this.error.set('Backend is not available yet.')
    });
  }
}

import { HttpClient } from '@angular/common/http';
import { Component, HostBinding, computed, effect, inject, signal } from '@angular/core';
import { ComposerPanelComponent } from './components/composer-panel.component';
import { DaysPanelComponent } from './components/days-panel.component';
import { HeroPanelComponent } from './components/hero-panel.component';
import { TasksPanelComponent } from './components/tasks-panel.component';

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

type RuntimeInfo = {
  backend_port: string;
  backend_url: string;
  frontend_port: string;
  frontend_url: string;
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HeroPanelComponent, ComposerPanelComponent, TasksPanelComponent, DaysPanelComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly http = inject(HttpClient);
  private mutationSnapshot: Todo[] | null = null;
  private nextOptimisticId = -1;

  protected readonly apiBaseUrl = '/api';
  protected readonly selectedDay = signal<string | null>(this.today());
  protected readonly title = signal('Daily todo');
  protected readonly version = signal('v0.1.16');
  protected readonly draftDay = signal(this.formatSwissDay(this.today()));
  protected readonly draftTitle = signal('');
  protected readonly draftNotes = signal('');
  protected readonly editingTodoId = signal<number | null>(null);
  protected readonly composerCollapsed = signal(false);
  protected readonly composerTitle = computed(() => (this.editingTodoId() ? 'Edit todo' : 'Add todo'));
  protected readonly submitLabel = computed(() => (this.editingTodoId() ? 'Save todo' : 'Add todo'));
  protected readonly composerToggleLabel = computed(() =>
    this.composerCollapsed() ? 'Expand add todo' : 'Collapse add todo'
  );
  protected readonly allTodos = signal<Todo[]>([]);
  protected readonly hideCompleted = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly theme = signal<'dark' | 'light'>(this.loadTheme());
  protected readonly runtimeInfo = signal<RuntimeInfo | null>(null);
  protected readonly backendUrl = computed(() => this.runtimeInfo()?.backend_url ?? '');
  protected readonly frontendUrl = computed(() => this.runtimeInfo()?.frontend_url ?? '');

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

  protected readonly days = computed(() => this.buildDaySummaries(this.allTodos()));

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
    this.loadData();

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

    const editingTodoId = this.editingTodoId();
    const notes = this.draftNotes();
    const existingTodo = editingTodoId ? this.allTodos().find((item) => item.id === editingTodoId) : null;
    const optimisticTodo: Todo = editingTodoId && existingTodo
      ? {
        ...existingTodo,
        day,
        title,
        notes
      }
      : {
        id: this.nextOptimisticId--,
        day,
        title,
        notes,
        done: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

    this.mutationSnapshot = this.allTodos();
    this.busy.set(true);
    this.error.set('');

    if (editingTodoId) {
      if (existingTodo) {
        this.upsertTodo(optimisticTodo);
      }
    } else {
      this.allTodos.update((current) => [optimisticTodo, ...current]);
    }

    const request = editingTodoId
      ? this.http.patch<Todo>(`${this.apiBaseUrl}/todos/${editingTodoId}`, {
        title,
        notes,
        day
      })
      : this.http.post<Todo>(`${this.apiBaseUrl}/todos`, {
        day,
        title,
        notes
      });

    request.subscribe({
      next: (todo) => {
        this.replaceOptimisticTodo(optimisticTodo.id, todo);
        this.clearComposer();
        this.selectedDay.set(day);
      },
      error: () => {
        this.restoreMutationSnapshot();
        this.error.set(editingTodoId ? 'Unable to update todo.' : 'Unable to save todo.');
      },
      complete: () => {
        this.busy.set(false);
        this.mutationSnapshot = null;
      }
    });
  }

  protected edit(todo: Todo): void {
    this.editingTodoId.set(todo.id);
    this.draftTitle.set(todo.title);
    this.draftNotes.set(todo.notes);
    this.draftDay.set(this.formatSwissDay(todo.day));
    this.selectedDay.set(todo.day);
  }

  protected cancelEdit(): void {
    this.clearComposer();
  }

  protected toggleComposer(): void {
    this.composerCollapsed.update((current) => !current);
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

  protected showCompletedLabel(): string {
    return this.hideCompleted() ? 'Show completed' : 'Hide completed';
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

  private clearComposer(): void {
    this.editingTodoId.set(null);
    this.draftTitle.set('');
    this.draftNotes.set('');
    this.draftDay.set(this.formatSwissDay(this.today()));
  }

  private loadData(): void {
    this.error.set('');

    this.http.get<RuntimeInfo>(`${this.apiBaseUrl}/runtime`).subscribe({
      next: (runtimeInfo) => this.runtimeInfo.set(runtimeInfo),
      error: () => this.runtimeInfo.set(null)
    });

    this.http.get<Todo[]>(`${this.apiBaseUrl}/todos`).subscribe({
      next: (todos) => {
        this.allTodos.set(todos);
      },
      error: () => this.error.set('Backend is not available yet.')
    });
  }

  private upsertTodo(todo: Todo): void {
    this.replaceTodoInSignal(this.allTodos, todo);
  }

  private replaceOptimisticTodo(optimisticId: number, todo: Todo): void {
    this.allTodos.update((current) => current.map((item) => (item.id === optimisticId ? todo : item)));
  }

  private restoreMutationSnapshot(): void {
    if (!this.mutationSnapshot) {
      return;
    }

    this.allTodos.set(this.mutationSnapshot);
    this.mutationSnapshot = null;
  }

  private replaceTodoInSignal(target: typeof this.allTodos, todo: Todo): void {
    target.update((current) => {
      const next = current.filter((item) => item.id !== todo.id);
      return [todo, ...next];
    });
  }

  private buildDaySummaries(todos: Todo[]): DaySummary[] {
    const grouped = new Map<string, DaySummary>();

    for (const todo of todos) {
      const summary = grouped.get(todo.day) ?? { day: todo.day, total: 0, completed: 0 };
      summary.total += 1;
      if (todo.done) {
        summary.completed += 1;
      }
      grouped.set(todo.day, summary);
    }

    return Array.from(grouped.values()).sort((left, right) => right.day.localeCompare(left.day));
  }
}

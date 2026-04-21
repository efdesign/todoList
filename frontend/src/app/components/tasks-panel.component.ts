import { Component, input, output } from '@angular/core';

type Todo = {
  id: number;
  day: string;
  title: string;
  notes: string;
  done: boolean;
  created_at: string;
  updated_at: string;
};

type GroupedTodo = {
  day: string;
  items: Todo[];
  doneCount: number;
};

@Component({
  selector: 'app-tasks-panel',
  standalone: true,
  styleUrls: ['./tasks-panel.component.css'],
  template: `
    <section class="panel list">
      <div class="panel-head">
        <div class="panel-head-actions">
          @if (!selectedDay()) {
            <button class="ghost collapse-toggle count-toggle" type="button" data-testid="toggle-completed" (click)="toggleCompleted.emit()">
              {{ visibleCount() }} items · {{ showCompletedLabel() }}
            </button>
          }
        </div>
        <h2>Tasks</h2>
        @if (selectedDay()) {
          <span>{{ selectedTodos().length }} items</span>
        }
      </div>

      @if (selectedDay()) {
        @if (selectedTodos().length === 0) {
          <p class="empty">No todos for this day yet.</p>
        } @else {
          @for (todo of selectedTodos(); track todo.id) {
            <article class="todo-card" [class.done]="todo.done" [attr.data-testid]="'todo-' + todo.id">
              <input class="todo-check" type="checkbox" [checked]="todo.done" [attr.data-testid]="'todo-toggle-' + todo.id" (change)="toggleTodo.emit(todo)" />
              <button class="todo-body" type="button" [attr.data-testid]="'todo-edit-' + todo.id" (click)="editTodo.emit(todo)">
                <span class="todo-title">{{ todo.title }}</span>
                @if (todo.notes) {
                  <div class="todo-meta">{{ todo.notes }}</div>
                }
              </button>
              <div class="todo-actions">
                <button class="ghost remove" type="button" [attr.data-testid]="'todo-remove-' + todo.id" (click)="removeTodo.emit(todo)">Remove</button>
              </div>
            </article>
          }
        }
      } @else {
        @if (groups().length === 0) {
          <p class="empty">No todos yet.</p>
        } @else {
          @for (group of groups(); track group.day) {
            <section class="group-block">
              <div class="group-head">
                <h3>{{ formatDay()(group.day) }}</h3>
                <span>{{ group.doneCount }}/{{ group.items.length }}</span>
              </div>
              @for (todo of group.items; track todo.id) {
                <article class="todo-card" [class.done]="todo.done" [attr.data-testid]="'todo-' + todo.id">
                  <input class="todo-check" type="checkbox" [checked]="todo.done" [attr.data-testid]="'todo-toggle-' + todo.id" (change)="toggleTodo.emit(todo)" />
                  <button class="todo-body" type="button" [attr.data-testid]="'todo-edit-' + todo.id" (click)="editTodo.emit(todo)">
                    <span class="todo-title">{{ todo.title }}</span>
                    @if (todo.notes) {
                      <div class="todo-meta">{{ todo.notes }}</div>
                    }
                  </button>
                  <div class="todo-actions">
                    <button class="ghost remove" type="button" [attr.data-testid]="'todo-remove-' + todo.id" (click)="removeTodo.emit(todo)">Remove</button>
                  </div>
                </article>
              }
            </section>
          }
        }
      }
    </section>
  `
})
export class TasksPanelComponent {
  readonly selectedDay = input<string | null>(null);
  readonly selectedTodos = input<Todo[]>([]);
  readonly groups = input<GroupedTodo[]>([]);
  readonly visibleCount = input(0);
  readonly showCompletedLabel = input('');
  readonly formatDay = input<(day: string) => string>((day) => day);
  readonly toggleCompleted = output<void>();
  readonly toggleTodo = output<Todo>();
  readonly editTodo = output<Todo>();
  readonly removeTodo = output<Todo>();
}

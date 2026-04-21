import { Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-composer-panel',
  standalone: true,
  imports: [FormsModule],
  styleUrls: ['./composer-panel.component.css'],
  template: `
    <section class="panel composer" [class.collapsed]="collapsed()">
      <div class="composer-inner">
        <div class="panel-head">
          <h2>{{ title() }}</h2>
          <div class="panel-head-actions">
            <span>{{ selectedDayLabel() }}</span>
            <button class="ghost collapse-toggle" type="button" data-testid="composer-toggle" (click)="toggle.emit()">
              {{ toggleLabel() }}
            </button>
          </div>
        </div>

        @if (!collapsed()) {
          <div class="composer-body">
            <div class="composer-row">
              <label class="task-field">
                Task
                <input data-testid="todo-title" [ngModel]="draftTitle()" (ngModelChange)="draftTitle.set($event)" placeholder="Write the next action" />
              </label>
              <label class="date-field">
                Date
                <input data-testid="todo-day" [ngModel]="draftDay()" (ngModelChange)="draftDay.set($event)" [placeholder]="dayPlaceholder()" inputmode="numeric" />
              </label>
            </div>
            <label>
              Notes
              <textarea data-testid="todo-notes" [ngModel]="draftNotes()" (ngModelChange)="draftNotes.set($event)" rows="4" placeholder="Optional detail"></textarea>
            </label>
            <div class="composer-actions">
              @if (editing()) {
                <button class="ghost cancel" type="button" data-testid="cancel-edit" (click)="cancel.emit()">Cancel edit</button>
              }
              <button class="primary" [disabled]="busy()" data-testid="submit-todo" (click)="submit.emit()">{{ submitLabel() }}</button>
            </div>
          </div>
        }
      </div>
    </section>
  `
})
export class ComposerPanelComponent {
  readonly title = input('');
  readonly selectedDayLabel = input('');
  readonly toggleLabel = input('');
  readonly draftTitle = model('');
  readonly draftDay = model('');
  readonly draftNotes = model('');
  readonly submitLabel = input('');
  readonly editing = input(false);
  readonly busy = input(false);
  readonly collapsed = input(false);
  readonly dayPlaceholder = input('TT.MM.JJJJ');
  readonly toggle = output<void>();
  readonly submit = output<void>();
  readonly cancel = output<void>();
}

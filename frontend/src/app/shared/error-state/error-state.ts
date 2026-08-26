import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Failure panel with a retry action, used wherever a list fails to load. */
@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="error">
      <mat-icon class="error__icon" color="warn">error_outline</mat-icon>
      <p class="error__title">Something went wrong</p>
      <p class="error__message">{{ message() }}</p>
      <button matButton="outlined" (click)="retry.emit()">
        <mat-icon>refresh</mat-icon>
        Try again
      </button>
    </div>
  `,
  styles: `
    .error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 48px 24px;
      text-align: center;
    }

    .error__icon {
      width: 40px;
      height: 40px;
      font-size: 40px;
    }

    .error__title {
      margin: 0;
      font-size: 1rem;
      font-weight: 500;
    }

    .error__message {
      margin: 0 0 8px;
      color: var(--mat-sys-on-surface-variant);
      font-size: 0.875rem;
    }
  `,
})
export class ErrorState {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}

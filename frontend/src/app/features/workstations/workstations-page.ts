import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Workstation } from '../../core/models/workstation.model';
import { NotificationService } from '../../core/services/notification.service';
import { WorkstationsService } from '../../core/services/workstations.service';
import { ConfirmService } from '../../shared/confirm.service';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { ErrorState } from '../../shared/error-state/error-state';
import { WorkstationFormData, WorkstationFormDialog } from './workstation-form-dialog';

@Component({
  selector: 'app-workstations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EmptyState,
    ErrorState,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './workstations-page.html',
})
export class WorkstationsPage implements OnInit {
  private readonly workstations = inject(WorkstationsService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  readonly displayedColumns = [
    'shortName',
    'name',
    'pcName',
    'allocationCount',
    'actions',
  ] as const;

  readonly rows = signal<Workstation[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.workstations.list().subscribe({
      next: (workstations) => {
        this.rows.set(workstations);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });
  }

  openForm(workstation?: Workstation): void {
    this.dialog
      .open<WorkstationFormDialog, WorkstationFormData, Workstation>(WorkstationFormDialog, {
        data: { workstation },
        width: '460px',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) {
          return;
        }

        this.notify.success(
          workstation
            ? `Workstation "${saved.name}" updated`
            : `Workstation "${saved.name}" created`,
        );
        this.load();
      });
  }

  remove(workstation: Workstation): void {
    const stillAllocated = workstation.allocationCount > 0;

    this.confirm
      .ask({
        title: 'Delete workstation',
        message: stillAllocated
          ? `"${workstation.name}" is allocated to ${workstation.allocationCount} assembly line(s). ` +
            'The API will refuse to delete it until those allocations are removed.'
          : `Delete "${workstation.name}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.workstations.remove(workstation.id).subscribe({
          next: () => {
            this.notify.success(`Workstation "${workstation.name}" deleted`);
            this.load();
          },
          error: (error: Error) => this.notify.error(error.message),
        });
      });
  }
}

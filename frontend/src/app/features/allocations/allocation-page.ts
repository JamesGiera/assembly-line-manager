import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Allocation } from '../../core/models/allocation.model';
import { AssemblyLine } from '../../core/models/assembly-line.model';
import { Workstation } from '../../core/models/workstation.model';
import { AllocationsService } from '../../core/services/allocations.service';
import { AssemblyLinesService } from '../../core/services/assembly-lines.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkstationsService } from '../../core/services/workstations.service';
import { ConfirmService } from '../../shared/confirm.service';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { ErrorState } from '../../shared/error-state/error-state';

/**
 * Manages the ordered workstations of one assembly line.
 *
 * Reordering is deliberately a two-step action: dragging only rearranges the
 * local list and marks it dirty, and "Save order" is what sends the PUT. That
 * keeps a long re-arrangement to a single request and lets the user back out.
 */
@Component({
  selector: 'app-allocation-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DragDropModule,
    EmptyState,
    ErrorState,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatListModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './allocation-page.html',
  styleUrl: './allocation-page.scss',
})
export class AllocationPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly assemblyLines = inject(AssemblyLinesService);
  private readonly allocations = inject(AllocationsService);
  private readonly workstations = inject(WorkstationsService);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  private readonly assemblyLineId = Number(this.route.snapshot.paramMap.get('id'));

  readonly line = signal<AssemblyLine | null>(null);
  readonly allocated = signal<Allocation[]>([]);
  readonly allWorkstations = signal<Workstation[]>([]);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly orderDirty = signal(false);

  readonly workstationToAdd = new FormControl<number | null>(null);

  /** Only workstations that are not on this line yet can be added. */
  readonly availableWorkstations = computed(() => {
    const taken = new Set(this.allocated().map((allocation) => allocation.workstationId));
    return this.allWorkstations().filter((workstation) => !taken.has(workstation.id));
  });

  readonly busy = computed(() => this.loading() || this.saving());

  constructor() {
    // The select is bound to a reactive control, so its enabled state has to be
    // driven through the control itself rather than a [disabled] attribute.
    effect(() => {
      const options = { emitEvent: false };
      if (this.saving()) {
        this.workstationToAdd.disable(options);
      } else {
        this.workstationToAdd.enable(options);
      }
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.orderDirty.set(false);

    this.assemblyLines.get(this.assemblyLineId).subscribe({
      next: (line) => {
        this.line.set(line);
        this.loadAllocations();
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });

    this.workstations.list().subscribe({
      next: (workstations) => this.allWorkstations.set(workstations),
      error: (error: Error) => this.notify.error(`Could not load workstations: ${error.message}`),
    });
  }

  /** Dragging only rearranges the local copy — the order is persisted on save. */
  drop(event: CdkDragDrop<Allocation[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    const reordered = [...this.allocated()];
    moveItemInArray(reordered, event.previousIndex, event.currentIndex);
    this.allocated.set(reordered);
    this.orderDirty.set(true);
  }

  saveOrder(): void {
    if (!this.orderDirty() || this.saving()) {
      return;
    }

    const workstationIds = this.allocated().map((allocation) => allocation.workstationId);

    this.saving.set(true);
    this.allocations.reorder(this.assemblyLineId, workstationIds).subscribe({
      next: (allocations) => {
        this.allocated.set(allocations);
        this.orderDirty.set(false);
        this.saving.set(false);
        this.notify.success('Workstation order saved');
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.notify.error(error.message);
        // The server rejected the new order, so go back to what it actually holds.
        this.loadAllocations();
      },
    });
  }

  discardOrder(): void {
    this.loadAllocations();
  }

  addWorkstation(): void {
    const workstationId = this.workstationToAdd.value;
    if (workstationId === null || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.allocations.allocate(this.assemblyLineId, workstationId).subscribe({
      next: (allocations) => {
        this.allocated.set(allocations);
        this.workstationToAdd.reset();
        this.orderDirty.set(false);
        this.saving.set(false);
        this.notify.success('Workstation allocated');
        this.refreshLineCounters();
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.notify.error(error.message);
      },
    });
  }

  removeAllocation(allocation: Allocation): void {
    this.confirm
      .ask({
        title: 'Remove workstation',
        message: `Remove "${allocation.name}" from this assembly line? The workstation itself is kept.`,
        confirmLabel: 'Remove',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.saving.set(true);
        this.allocations.deallocate(this.assemblyLineId, allocation.workstationId).subscribe({
          next: (allocations) => {
            this.allocated.set(allocations);
            this.orderDirty.set(false);
            this.saving.set(false);
            this.notify.success(`"${allocation.name}" removed from the line`);
            this.refreshLineCounters();
          },
          error: (error: Error) => {
            this.saving.set(false);
            this.notify.error(error.message);
          },
        });
      });
  }

  private loadAllocations(): void {
    this.loading.set(true);

    this.allocations.list(this.assemblyLineId).subscribe({
      next: (allocations) => {
        this.allocated.set(allocations);
        this.orderDirty.set(false);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });
  }

  /** Keeps the "N workstations" badge in the header in sync after a change. */
  private refreshLineCounters(): void {
    this.assemblyLines.get(this.assemblyLineId).subscribe({
      next: (line) => this.line.set(line),
      error: () => {
        // Purely cosmetic; the allocation list itself is already up to date.
      },
    });
  }
}

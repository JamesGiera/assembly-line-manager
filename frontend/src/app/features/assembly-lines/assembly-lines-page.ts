import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { AssemblyLine, AssemblyLineFilters } from '../../core/models/assembly-line.model';
import { Product } from '../../core/models/product.model';
import { AssemblyLinesService } from '../../core/services/assembly-lines.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProductsService } from '../../core/services/products.service';
import { ConfirmService } from '../../shared/confirm.service';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { ErrorState } from '../../shared/error-state/error-state';
import { AssemblyLineFormData, AssemblyLineFormDialog } from './assembly-line-form-dialog';

@Component({
  selector: 'app-assembly-lines-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EmptyState,
    ErrorState,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './assembly-lines-page.html',
  styleUrl: './assembly-lines-page.scss',
})
export class AssemblyLinesPage implements OnInit {
  private readonly assemblyLines = inject(AssemblyLinesService);
  private readonly products = inject(ProductsService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);
  private readonly formBuilder = inject(FormBuilder);

  readonly displayedColumns = ['name', 'product', 'active', 'workstationCount', 'actions'] as const;

  readonly rows = signal<AssemblyLine[]>([]);
  readonly productOptions = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  /** `null` on either control means "no filter", which is what the API expects. */
  readonly filterForm = this.formBuilder.group({
    productId: [null as number | null],
    active: [null as boolean | null],
  });

  private readonly activeFilters = signal<AssemblyLineFilters>({});
  readonly hasFilters = computed(() => {
    const filters = this.activeFilters();
    return filters.productId != null || filters.active != null;
  });

  ngOnInit(): void {
    this.loadProducts();
    this.load();
  }

  applyFilters(): void {
    const { productId, active } = this.filterForm.getRawValue();
    this.activeFilters.set({ productId, active });
    this.load();
  }

  clearFilters(): void {
    this.filterForm.reset({ productId: null, active: null });
    this.activeFilters.set({});
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.assemblyLines.list(this.activeFilters()).subscribe({
      next: (lines) => {
        this.rows.set(lines);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });
  }

  openForm(assemblyLine?: AssemblyLine): void {
    this.dialog
      .open<AssemblyLineFormDialog, AssemblyLineFormData, AssemblyLine>(AssemblyLineFormDialog, {
        data: { assemblyLine, products: this.productOptions() },
        width: '460px',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) {
          return;
        }

        this.notify.success(
          assemblyLine
            ? `Assembly line "${saved.name}" updated`
            : `Assembly line "${saved.name}" created`,
        );
        this.loadProducts();
        this.load();
      });
  }

  remove(assemblyLine: AssemblyLine): void {
    this.confirm
      .ask({
        title: 'Delete assembly line',
        message:
          `Delete "${assemblyLine.name}"? Its ${assemblyLine.workstationCount} allocation(s) ` +
          'will be removed as well. The workstations themselves are kept.',
        confirmLabel: 'Delete',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.assemblyLines.remove(assemblyLine.id).subscribe({
          next: () => {
            this.notify.success(`Assembly line "${assemblyLine.name}" deleted`);
            this.loadProducts();
            this.load();
          },
          error: (error: Error) => this.notify.error(error.message),
        });
      });
  }

  private loadProducts(): void {
    this.products.list().subscribe({
      next: (products) => this.productOptions.set(products),
      error: (error: Error) => this.notify.error(`Could not load products: ${error.message}`),
    });
  }
}

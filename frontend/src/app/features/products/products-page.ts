import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Product } from '../../core/models/product.model';
import { NotificationService } from '../../core/services/notification.service';
import { ProductsService } from '../../core/services/products.service';
import { ConfirmService } from '../../shared/confirm.service';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { ErrorState } from '../../shared/error-state/error-state';
import { ProductFormData, ProductFormDialog } from './product-form-dialog';

@Component({
  selector: 'app-products-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    EmptyState,
    ErrorState,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './products-page.html',
})
export class ProductsPage implements OnInit {
  private readonly products = inject(ProductsService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  readonly displayedColumns = ['name', 'assemblyLineCount', 'updatedAt', 'actions'] as const;

  readonly rows = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.products.list().subscribe({
      next: (products) => {
        this.rows.set(products);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });
  }

  openForm(product?: Product): void {
    this.dialog
      .open<ProductFormDialog, ProductFormData, Product>(ProductFormDialog, {
        data: { product },
        width: '440px',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) {
          return;
        }

        this.notify.success(
          product ? `Product "${saved.name}" updated` : `Product "${saved.name}" created`,
        );
        this.load();
      });
  }

  remove(product: Product): void {
    this.confirm
      .ask({
        title: 'Delete product',
        message: `Delete "${product.name}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.products.remove(product.id).subscribe({
          next: () => {
            this.notify.success(`Product "${product.name}" deleted`);
            this.load();
          },
          error: (error: Error) => this.notify.error(error.message),
        });
      });
  }
}

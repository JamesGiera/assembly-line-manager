import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Product, ProductPayload } from '../../core/models/product.model';
import { ProductsService } from '../../core/services/products.service';

export interface ProductFormData {
  /** `undefined` opens the dialog in "create" mode. */
  product?: Product;
}

@Component({
  selector: 'app-product-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    ReactiveFormsModule,
  ],
  templateUrl: './product-form-dialog.html',
})
export class ProductFormDialog {
  private readonly dialogRef = inject<MatDialogRef<ProductFormDialog, Product>>(MatDialogRef);
  private readonly data = inject<ProductFormData>(MAT_DIALOG_DATA);
  private readonly products = inject(ProductsService);
  private readonly formBuilder = inject(FormBuilder);

  readonly isEdit = this.data.product !== undefined;
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: [this.data.product?.name ?? '', [Validators.required, Validators.maxLength(120)]],
  });

  cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: ProductPayload = { name: this.form.getRawValue().name.trim() };
    const request = this.data.product
      ? this.products.update(this.data.product.id, payload)
      : this.products.create(payload);

    this.saving.set(true);
    this.errorMessage.set(null);

    request.subscribe({
      next: (product) => this.dialogRef.close(product),
      error: (error: Error) => {
        this.saving.set(false);
        this.errorMessage.set(error.message);
      },
    });
  }
}

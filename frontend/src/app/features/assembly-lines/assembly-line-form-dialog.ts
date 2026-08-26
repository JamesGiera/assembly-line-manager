import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { AssemblyLine, AssemblyLinePayload } from '../../core/models/assembly-line.model';
import { Product } from '../../core/models/product.model';
import { AssemblyLinesService } from '../../core/services/assembly-lines.service';

export interface AssemblyLineFormData {
  /** `undefined` opens the dialog in "create" mode. */
  assemblyLine?: AssemblyLine;
  products: Product[];
}

@Component({
  selector: 'app-assembly-line-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './assembly-line-form-dialog.html',
})
export class AssemblyLineFormDialog {
  private readonly dialogRef =
    inject<MatDialogRef<AssemblyLineFormDialog, AssemblyLine>>(MatDialogRef);
  private readonly data = inject<AssemblyLineFormData>(MAT_DIALOG_DATA);
  private readonly assemblyLines = inject(AssemblyLinesService);
  private readonly formBuilder = inject(FormBuilder);

  readonly isEdit = this.data.assemblyLine !== undefined;
  readonly products = this.data.products;
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: [this.data.assemblyLine?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    productId: [this.data.assemblyLine?.productId ?? (null as number | null), Validators.required],
    active: [this.data.assemblyLine?.active ?? true],
  });

  cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    const raw = this.form.getRawValue();

    if (this.form.invalid || raw.productId === null || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: AssemblyLinePayload = {
      name: raw.name.trim(),
      productId: raw.productId,
      active: raw.active,
    };

    const request = this.data.assemblyLine
      ? this.assemblyLines.update(this.data.assemblyLine.id, payload)
      : this.assemblyLines.create(payload);

    this.saving.set(true);
    this.errorMessage.set(null);

    request.subscribe({
      next: (assemblyLine) => this.dialogRef.close(assemblyLine),
      error: (error: Error) => {
        this.saving.set(false);
        this.errorMessage.set(error.message);
      },
    });
  }
}

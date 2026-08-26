import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Workstation, WorkstationPayload } from '../../core/models/workstation.model';
import { WorkstationsService } from '../../core/services/workstations.service';

export interface WorkstationFormData {
  /** `undefined` opens the dialog in "create" mode. */
  workstation?: Workstation;
}

@Component({
  selector: 'app-workstation-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    ReactiveFormsModule,
  ],
  templateUrl: './workstation-form-dialog.html',
})
export class WorkstationFormDialog {
  private readonly dialogRef =
    inject<MatDialogRef<WorkstationFormDialog, Workstation>>(MatDialogRef);
  private readonly data = inject<WorkstationFormData>(MAT_DIALOG_DATA);
  private readonly workstations = inject(WorkstationsService);
  private readonly formBuilder = inject(FormBuilder);

  readonly isEdit = this.data.workstation !== undefined;
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    shortName: [
      this.data.workstation?.shortName ?? '',
      [Validators.required, Validators.maxLength(32)],
    ],
    name: [this.data.workstation?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    pcName: [this.data.workstation?.pcName ?? '', [Validators.required, Validators.maxLength(64)]],
  });

  cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: WorkstationPayload = {
      shortName: raw.shortName.trim(),
      name: raw.name.trim(),
      pcName: raw.pcName.trim(),
    };

    const request = this.data.workstation
      ? this.workstations.update(this.data.workstation.id, payload)
      : this.workstations.create(payload);

    this.saving.set(true);
    this.errorMessage.set(null);

    request.subscribe({
      next: (workstation) => this.dialogRef.close(workstation),
      error: (error: Error) => {
        this.saving.set(false);
        this.errorMessage.set(error.message);
      },
    });
  }
}

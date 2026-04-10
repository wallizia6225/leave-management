import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastModule } from 'primeng/toast';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../core/services/api.service';
import { LeaveStateService } from '../../core/services/leave-state.service';
import { LeaveType } from '../../core/models/leave.models';

@Component({
  selector: 'app-leave-types',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    ToggleSwitchModule,
    ToastModule,
    TagModule,
    TooltipModule
  ],
  providers: [MessageService],
  templateUrl: './leave-types.component.html',
  styleUrl: './leave-types.component.scss'
})
export class LeaveTypesComponent implements OnInit {
  leaveTypes: LeaveType[] = [];
  loading = false;
  dialogVisible = false;
  editMode = false;
  saving = false;
  form!: FormGroup;

  private editId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private state: LeaveStateService,
    private msg: MessageService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadLeaveTypes();
  }

  initForm(): void {
    this.form = this.fb.group({
      name:        ['', Validators.required],
      description: [''],
      defaultDays: [null, [Validators.required, Validators.min(1)]],
      isAccrued:   [false],
      isActive:    [true]
    });
  }

  loadLeaveTypes(): void {
    this.loading = true;
    this.api.getLeaveTypes().pipe(catchError(() => of([]))).subscribe(types => {
      this.leaveTypes = types;
      this.state.setLeaveTypes(types);
      this.loading = false;
    });
  }

  openDialog(lt?: LeaveType): void {
    this.editMode = !!lt;
    this.editId   = lt?.id ?? null;
    if (lt) {
      this.form.patchValue({
        name:        lt.name,
        description: lt.description,
        defaultDays: lt.defaultDays,
        isAccrued:   lt.isAccrued,
        isActive:    lt.isActive
      });
    } else {
      this.form.reset({ isAccrued: false, isActive: true });
    }
    this.dialogVisible = true;
  }

  resetForm(): void {
    this.form.reset({ isAccrued: false, isActive: true });
    this.editId = null;
  }

  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && c?.touched);
  }

  onSave(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.saving = true;

    const payload = {
      name:        this.form.value.name,
      description: this.form.value.description ?? '',
      defaultDays: this.form.value.defaultDays,
      isAccrued:   this.form.value.isAccrued,
      isActive:    this.form.value.isActive
    };

    const obs = this.editMode && this.editId
      ? this.api.updateLeaveType(this.editId, payload)
      : this.api.createLeaveType(payload);

    obs.subscribe({
      next: saved => {
        this.leaveTypes = this.editMode
          ? this.leaveTypes.map(t => t.id === saved.id ? saved : t)
          : [...this.leaveTypes, saved];
        this.state.setLeaveTypes(this.leaveTypes);
        this.msg.add({
          severity: 'success',
          summary: 'Saved',
          detail: `Leave type ${this.editMode ? 'updated' : 'created'} successfully.`
        });
        this.dialogVisible = false;
        this.saving = false;
      },
      error: err => {
        this.msg.add({ severity: 'error', summary: 'Error', detail: err });
        this.saving = false;
      }
    });
  }

  onDelete(lt: LeaveType): void {
    this.api.deleteLeaveType(lt.id).subscribe({
      next: () => {
        this.leaveTypes = this.leaveTypes.filter(t => t.id !== lt.id);
        this.state.setLeaveTypes(this.leaveTypes);
        this.msg.add({ severity: 'success', summary: 'Deleted', detail: `"${lt.name}" deleted.` });
      },
      error: err => this.msg.add({ severity: 'error', summary: 'Error', detail: err })
    });
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextarea } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../core/services/api.service';
import { LeaveStateService } from '../../core/services/leave-state.service';
import { LeaveBalance } from '../../core/models/leave.models';

const DRAFT_KEY = 'leave_draft';

@Component({
  selector: 'app-apply-leave',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    CalendarModule,
    InputTextarea,
    ButtonModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './apply-leave.component.html',
  styleUrl: './apply-leave.component.scss'
})
export class ApplyLeaveComponent implements OnInit {
  form!: FormGroup;
  leaveTypeOptions: any[] = [];
  balances: LeaveBalance[] = [];
  lowBalanceWarning = false;
  conflictWarning = false;
  submitting = false;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private state: LeaveStateService,
    private msg: MessageService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      leaveTypeId: [null, Validators.required],
      startDate:   [null, Validators.required],
      endDate:     [null, Validators.required],
      reason:      ['',   Validators.required]
    }, { validators: this.dateRangeValidator });

    this.state.leaveTypes.subscribe(types => {
      this.leaveTypeOptions = types.map(t => ({ label: t.name, value: t.id }));
    });

    this.state.leaveBalance.subscribe(b => (this.balances = b));

    if (!this.state.getLeaveTypesSnapshot().length) {
      this.api.getLeaveTypes().pipe(catchError(() => of([]))).subscribe(t => this.state.setLeaveTypes(t));
    }
    if (!this.state.getLeaveBalanceSnapshot().length) {
      this.api.getLeaveBalance(this.api.currentEmployeeId)
        .pipe(catchError(() => of([])))
        .subscribe(b => this.state.setLeaveBalance(b));
    }

    this.restoreDraft();
    this.form.valueChanges.subscribe(v => localStorage.setItem(DRAFT_KEY, JSON.stringify(v)));
  }

  dateRangeValidator(g: FormGroup) {
    const s = g.get('startDate')?.value;
    const e = g.get('endDate')?.value;
    if (s && e && new Date(e) < new Date(s)) return { endBeforeStart: true };
    return null;
  }

  restoreDraft(): void {
    const draft = localStorage.getItem(DRAFT_KEY);
    if (!draft) return;
    try {
      const d = JSON.parse(draft);
      this.form.patchValue({
        ...d,
        startDate: d.startDate ? new Date(d.startDate) : null,
        endDate:   d.endDate   ? new Date(d.endDate)   : null
      });
      this.msg.add({ severity: 'info', summary: 'Draft Restored', detail: 'Your previous draft has been restored.' });
    } catch {}
  }

  checkBalance(): void {
    const id  = this.form.value.leaveTypeId;
    const bal = this.balances.find(b => b.leaveTypeId === id);
    this.lowBalanceWarning = !!bal && bal.remainingDays <= 2;
  }

  onDateChange(): void {
    this.checkConflict();
  }

  checkConflict(): void {
    const { startDate, endDate } = this.form.value;
    if (!startDate || !endDate) return;

    // Use the real backend overlap check endpoint
    const start = (startDate as Date).toISOString();
    const end   = (endDate as Date).toISOString();

    this.api.checkOverlap(this.api.currentEmployeeId, start, end)
      .pipe(catchError(() => of(false)))
      .subscribe(hasOverlap => {
        this.conflictWarning = hasOverlap;
      });
  }

  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && c?.touched);
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.submitting = true;

    const v = this.form.value;
    const payload = {
      employeeId:  this.api.currentEmployeeId,
      leaveTypeId: v.leaveTypeId,
      startDate:   (v.startDate as Date).toISOString(),
      endDate:     (v.endDate   as Date).toISOString(),
      reason:      v.reason
    };

    this.api.submitLeaveRequest(payload).subscribe({
      next: () => {
        this.msg.add({ severity: 'success', summary: 'Submitted', detail: 'Leave request submitted successfully.' });
        this.form.reset();
        localStorage.removeItem(DRAFT_KEY);
        this.submitting = false;
        // Refresh balance after submission
        this.api.getLeaveBalance(this.api.currentEmployeeId)
          .pipe(catchError(() => of([])))
          .subscribe(b => this.state.setLeaveBalance(b));
      },
      error: err => {
        this.msg.add({ severity: 'error', summary: 'Error', detail: err });
        this.submitting = false;
      }
    });
  }

  clearDraft(): void {
    localStorage.removeItem(DRAFT_KEY);
    this.form.reset();
    this.msg.add({ severity: 'info', summary: 'Draft Cleared', detail: 'Draft has been cleared.' });
  }
}

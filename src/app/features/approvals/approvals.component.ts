import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextarea } from 'primeng/inputtextarea';
import { ToastModule } from 'primeng/toast';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../core/services/api.service';
import { LeaveRequest } from '../../core/models/leave.models';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextarea,
    ToastModule,
    TagModule,
    TooltipModule
  ],
  providers: [MessageService],
  templateUrl: './approvals.component.html',
  styleUrl: './approvals.component.scss'
})
export class ApprovalsComponent implements OnInit {
  requests: LeaveRequest[] = [];
  selected: LeaveRequest[] = [];
  loading = false;
  rejectDialogVisible = false;
  rejectComment = '';

  private targetRequest: LeaveRequest | null = null;
  private isBulk = false;

  constructor(private api: ApiService, private msg: MessageService) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    // Fetch all Pending requests across all employees
    this.api.getLeaveRequests({ status: 'Pending' })
      .pipe(catchError(() => of([])))
      .subscribe(data => {
        this.requests = data;
        this.loading = false;
      });
  }

  approve(req: LeaveRequest): void {
    this.api.processLeaveRequest(req.id, { isApproved: true, rejectionReason: '' })
      .subscribe({
        next: () => {
          this.msg.add({ severity: 'success', summary: 'Approved', detail: `Leave request for ${req.employeeName} approved.` });
          this.requests = this.requests.filter(r => r.id !== req.id);
        },
        error: err => this.msg.add({ severity: 'error', summary: 'Error', detail: err })
      });
  }

  openRejectDialog(req: LeaveRequest): void {
    this.targetRequest = req;
    this.isBulk = false;
    this.rejectComment = '';
    this.rejectDialogVisible = true;
  }

  openBulkReject(): void {
    this.isBulk = true;
    this.rejectComment = '';
    this.rejectDialogVisible = true;
  }

  confirmReject(): void {
    this.rejectDialogVisible = false;
    if (this.isBulk) {
      this.bulkProcess(false, this.rejectComment);
    } else if (this.targetRequest) {
      this.api.processLeaveRequest(this.targetRequest.id, {
        isApproved: false,
        rejectionReason: this.rejectComment
      }).subscribe({
        next: () => {
          this.msg.add({ severity: 'warn', summary: 'Rejected', detail: 'Leave request rejected.' });
          this.requests = this.requests.filter(r => r.id !== this.targetRequest!.id);
          this.targetRequest = null;
        },
        error: err => this.msg.add({ severity: 'error', summary: 'Error', detail: err })
      });
    }
  }

  bulkProcess(isApproved: boolean, rejectionReason = ''): void {
    if (!this.selected.length) return;

    // No bulk endpoint — fire parallel requests with forkJoin
    const calls = this.selected.map(r =>
      this.api.processLeaveRequest(r.id, { isApproved, rejectionReason })
        .pipe(catchError(() => of(null)))
    );

    forkJoin(calls).subscribe(() => {
      const label = isApproved ? 'Approved' : 'Rejected';
      this.msg.add({
        severity: isApproved ? 'success' : 'warn',
        summary: `Bulk ${label}`,
        detail: `${this.selected.length} requests ${label.toLowerCase()}.`
      });
      const ids = new Set(this.selected.map(r => r.id));
      this.requests = this.requests.filter(r => !ids.has(r.id));
      this.selected = [];
    });
  }

  bulkAction(isApproved: boolean): void {
    this.bulkProcess(isApproved);
  }
}

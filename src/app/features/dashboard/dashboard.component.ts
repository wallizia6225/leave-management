import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, of } from 'rxjs';
import { debounceTime, switchMap, catchError } from 'rxjs/operators';

import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../core/services/api.service';
import { LeaveStateService } from '../../core/services/leave-state.service';
import { LeaveRequest, LeaveBalance } from '../../core/models/leave.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    DropdownModule,
    CalendarModule,
    ButtonModule,
    TagModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  requests: LeaveRequest[] = [];
  balances: LeaveBalance[] = [];
  loading = false;

  filters: any = { status: null, leaveTypeId: null, dateRange: null };

  statusOptions = [
    { label: 'Pending',   value: 'Pending' },
    { label: 'Approved',  value: 'Approved' },
    { label: 'Rejected',  value: 'Rejected' },
    { label: 'Cancelled', value: 'Cancelled' }
  ];

  leaveTypeOptions: any[] = [];

  private filterSubject = new Subject<any>();

  constructor(
    private api: ApiService,
    private state: LeaveStateService,
    private msg: MessageService
  ) {}

  ngOnInit(): void {
    this.loadBalance();
    this.loadLeaveTypes();
    this.loadRequests();

    // Debounced filter → switchMap to cancel in-flight requests
    this.filterSubject.pipe(
      debounceTime(400),
      switchMap(f => {
        this.loading = true;
        return this.api.getLeaveRequests(f).pipe(catchError(() => of([])));
      })
    ).subscribe(data => {
      this.requests = data;
      this.loading = false;
    });
  }

  loadRequests(): void {
    this.loading = true;
    // Load only current employee's requests
    this.api.getLeaveRequests({ employeeId: this.api.currentEmployeeId })
      .pipe(catchError(() => of([])))
      .subscribe(data => {
        this.requests = data;
        this.loading = false;
      });
  }

  loadBalance(): void {
    this.api.getLeaveBalance(this.api.currentEmployeeId)
      .pipe(catchError(() => of([])))
      .subscribe(b => {
        this.balances = b;
        this.state.setLeaveBalance(b);
      });
  }

  loadLeaveTypes(): void {
    // Use cached state first
    this.state.leaveTypes.subscribe(types => {
      if (types.length) {
        this.leaveTypeOptions = types.map(t => ({ label: t.name, value: t.id }));
      }
    });
    this.api.getLeaveTypes().pipe(catchError(() => of([]))).subscribe(types => {
      this.state.setLeaveTypes(types);
      this.leaveTypeOptions = types.map(t => ({ label: t.name, value: t.id }));
    });
  }

  onFilterChange(): void {
    const f: any = { employeeId: this.api.currentEmployeeId };
    if (this.filters.status)     f['status']      = this.filters.status;
    if (this.filters.leaveTypeId) f['leaveTypeId'] = this.filters.leaveTypeId;
    // API expects ISO date-time strings for fromDate / toDate
    if (this.filters.dateRange?.[0]) f['fromDate'] = (this.filters.dateRange[0] as Date).toISOString();
    if (this.filters.dateRange?.[1]) f['toDate']   = (this.filters.dateRange[1] as Date).toISOString();
    this.filterSubject.next(f);
  }

  getSeverity(status: string): 'success' | 'warn' | 'danger' | 'info' | 'secondary' {
    const map: Record<string, any> = {
      Approved: 'success',
      Rejected: 'danger',
      Pending:  'warn',
      Cancelled: 'secondary'
    };
    return map[status] ?? 'info';
  }

  exportCSV(): void {
    const headers = ['Employee', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status'];
    const rows = this.requests.map(r => [
      r.employeeName,
      r.leaveTypeName,
      r.startDate?.split('T')[0],
      r.endDate?.split('T')[0],
      r.daysRequested,
      r.status
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leave-requests.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}

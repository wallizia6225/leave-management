import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../core/services/api.service';
import { LeaveStateService } from '../../core/services/leave-state.service';
import { LeaveBalance } from '../../core/models/leave.models';

@Component({
  selector: 'app-leave-balance',
  standalone: true,
  imports: [CommonModule, ButtonModule, ToastModule, TooltipModule],
  providers: [MessageService],
  templateUrl: './leave-balance.component.html',
  styleUrl: './leave-balance.component.scss'
})
export class LeaveBalanceComponent implements OnInit {
  balances: LeaveBalance[] = [];
  loading = false;

  constructor(
    private api: ApiService,
    private state: LeaveStateService,
    private msg: MessageService
  ) {}

  ngOnInit(): void {
    const cached = this.state.getLeaveBalanceSnapshot();
    if (cached.length) {
      this.balances = cached;
      return;
    }
    this.loadBalance();
  }

  loadBalance(): void {
    this.loading = true;
    this.api.getLeaveBalance(this.api.currentEmployeeId)
      .pipe(catchError(() => of([])))
      .subscribe(b => {
        this.balances = b;
        this.state.setLeaveBalance(b);
        this.loading = false;
      });
  }

  recalculate(): void {
    this.loading = true;
    this.api.recalculateLeaveBalance(this.api.currentEmployeeId)
      .pipe(catchError(() => of(undefined)))
      .subscribe(() => {
        this.msg.add({ severity: 'info', summary: 'Recalculated', detail: 'Balance recalculated.' });
        this.loadBalance();
      });
  }

  getUsedPercent(b: LeaveBalance): number {
    return b.totalDays > 0 ? Math.min((b.usedDays / b.totalDays) * 100, 100) : 0;
  }
}

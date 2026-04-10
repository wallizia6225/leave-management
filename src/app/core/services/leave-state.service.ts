import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { LeaveBalance, LeaveType, Employee } from '../models/leave.models';

@Injectable({ providedIn: 'root' })
export class LeaveStateService {
  private leaveTypes$   = new BehaviorSubject<LeaveType[]>([]);
  private leaveBalance$ = new BehaviorSubject<LeaveBalance[]>([]);
  private employee$     = new BehaviorSubject<Employee | null>(null);

  leaveTypes   = this.leaveTypes$.asObservable();
  leaveBalance = this.leaveBalance$.asObservable();
  employee     = this.employee$.asObservable();

  setLeaveTypes(types: LeaveType[])       { this.leaveTypes$.next(types); }
  setLeaveBalance(balance: LeaveBalance[]) { this.leaveBalance$.next(balance); }
  setEmployee(emp: Employee)               { this.employee$.next(emp); }

  getLeaveTypesSnapshot()   { return this.leaveTypes$.getValue(); }
  getLeaveBalanceSnapshot() { return this.leaveBalance$.getValue(); }
  getEmployeeSnapshot()     { return this.employee$.getValue(); }
}

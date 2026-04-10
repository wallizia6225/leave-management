import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  Employee,
  LeaveType,
  LeaveTypePayload,
  LeaveRequest,
  SubmitLeavePayload,
  ProcessLeavePayload,
  LeaveBalance,
  Settlement
} from '../models/leave.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = 'https://baggy-deuce-evasion.ngrok-free.dev/api';

  // Fixed employee ID — replace with auth service value when auth is added
  readonly currentEmployeeId = 1;
  readonly processorId = 1;

  constructor(private http: HttpClient) {}

  private handleError(err: any): Observable<never> {
    const msg = err?.error?.message || err?.error?.title || err?.message || 'An error occurred';
    return throwError(() => msg);
  }

  // ─── Employees ─────────────────────────────────────────────────────────────

  getActiveEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.base}/Employees/active`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getEmployee(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${this.base}/Employees/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  // ─── Leave Types ───────────────────────────────────────────────────────────

  getLeaveTypes(): Observable<LeaveType[]> {
    return this.http.get<LeaveType[]>(`${this.base}/LeaveTypes`)
      .pipe(catchError(e => this.handleError(e)));
  }

  getLeaveType(id: number): Observable<LeaveType> {
    return this.http.get<LeaveType>(`${this.base}/LeaveTypes/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  createLeaveType(payload: LeaveTypePayload): Observable<LeaveType> {
    return this.http.post<LeaveType>(`${this.base}/LeaveTypes`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  updateLeaveType(id: number, payload: LeaveTypePayload): Observable<LeaveType> {
    return this.http.put<LeaveType>(`${this.base}/LeaveTypes/${id}`, { id, ...payload })
      .pipe(catchError(e => this.handleError(e)));
  }

  deleteLeaveType(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/LeaveTypes/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  // ─── Leave Requests ────────────────────────────────────────────────────────

  getLeaveRequests(filters?: {
    employeeId?: number;
    status?: string;
    leaveTypeId?: number;
    fromDate?: string;
    toDate?: string;
  }): Observable<LeaveRequest[]> {
    let params = new HttpParams();
    if (filters?.employeeId) params = params.set('employeeId', filters.employeeId);
    if (filters?.status)     params = params.set('status', filters.status);
    if (filters?.leaveTypeId) params = params.set('leaveTypeId', filters.leaveTypeId);
    if (filters?.fromDate)   params = params.set('fromDate', filters.fromDate);
    if (filters?.toDate)     params = params.set('toDate', filters.toDate);
    return this.http.get<LeaveRequest[]>(`${this.base}/LeaveRequests`, { params })
      .pipe(catchError(e => this.handleError(e)));
  }

  getLeaveRequest(id: number): Observable<LeaveRequest> {
    return this.http.get<LeaveRequest>(`${this.base}/LeaveRequests/${id}`)
      .pipe(catchError(e => this.handleError(e)));
  }

  submitLeaveRequest(payload: SubmitLeavePayload): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(`${this.base}/LeaveRequests`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }

  processLeaveRequest(id: number, payload: ProcessLeavePayload): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(
      `${this.base}/LeaveRequests/${id}/process?processorId=${this.processorId}`,
      payload
    ).pipe(catchError(e => this.handleError(e)));
  }

  cancelLeaveRequest(id: number): Observable<void> {
    return this.http.post<void>(`${this.base}/LeaveRequests/${id}/cancel`, {})
      .pipe(catchError(e => this.handleError(e)));
  }

  checkOverlap(employeeId: number, startDate: string, endDate: string): Observable<boolean> {
    const params = new HttpParams()
      .set('employeeId', employeeId)
      .set('startDate', startDate)
      .set('endDate', endDate);
    return this.http.get<{ hasOverlap: boolean }>(`${this.base}/LeaveRequests/check-overlap`, { params }).pipe(
      map(res => res.hasOverlap),
      catchError(e => this.handleError(e))
    );
  }

  // ─── Leave Balances ────────────────────────────────────────────────────────

  getLeaveBalance(employeeId: number): Observable<LeaveBalance[]> {
    return this.http.get<any[]>(`${this.base}/LeaveBalances/employee/${employeeId}`).pipe(
      map(items => items.map(item => ({
        ...item,
        leaveTypeName: item.leaveType?.name ?? item.leaveTypeName ?? 'Unknown',
        remainingDays: (item.totalDays ?? 0) - (item.usedDays ?? 0)
      }))),
      catchError(e => this.handleError(e))
    );
  }

  recalculateLeaveBalance(employeeId: number): Observable<void> {
    return this.http.post<void>(`${this.base}/LeaveBalances/employee/${employeeId}/recalculate`, {})
      .pipe(catchError(e => this.handleError(e)));
  }

  // ─── Settlements ───────────────────────────────────────────────────────────

  getSettlements(employeeId?: number): Observable<Settlement[]> {
    let params = new HttpParams();
    if (employeeId) params = params.set('employeeId', employeeId);
    return this.http.get<Settlement[]>(`${this.base}/Settlements`, { params })
      .pipe(catchError(e => this.handleError(e)));
  }

  createSettlement(payload: Settlement): Observable<Settlement> {
    return this.http.post<Settlement>(`${this.base}/Settlements`, payload)
      .pipe(catchError(e => this.handleError(e)));
  }
}

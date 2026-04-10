// ─── Employees ───────────────────────────────────────────────────────────────
export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  hireDate: string;
  createdAt: string;
}

// ─── Leave Types ─────────────────────────────────────────────────────────────
export interface LeaveType {
  id: number;
  name: string;
  description: string;
  defaultDays: number;
  isAccrued: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface LeaveTypePayload {
  name: string;
  description: string;
  defaultDays: number;
  isAccrued: boolean;
  isActive: boolean;
}

// ─── Leave Requests ───────────────────────────────────────────────────────────
export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  startDate: string;        // ISO date-time string from API
  endDate: string;
  daysRequested: number;
  reason: string;
  status: string;           // "Pending" | "Approved" | "Rejected" | "Cancelled"
  requestedAt: string;
  rejectionReason: string;
}

export interface SubmitLeavePayload {
  employeeId: number;
  leaveTypeId: number;
  startDate: string;        // ISO date-time
  endDate: string;
  reason: string;
}

export interface ProcessLeavePayload {
  isApproved: boolean;
  rejectionReason: string;
}

// ─── Leave Balances ───────────────────────────────────────────────────────────
export interface LeaveBalance {
  id: number;
  employeeId: number;
  leaveTypeId: number;
  leaveTypeName: string;
  totalDays: number;
  usedDays: number;
  remainingDays: number;    // computed: totalDays - usedDays
  year: number;
  lastUpdated: string;
}

// ─── Settlements ─────────────────────────────────────────────────────────────
export interface Settlement {
  id?: number;
  employeeId: number;
  leaveTypeId: number;
  adjustmentDays: number;
  reason: string;
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Admin Overview</h2>
        <p class="muted">Live hospital performance, analytics &amp; user management</p>
      </div>
      <div style="display:flex; gap:0.5rem;">
        <button class="btn btn-outline" [class.btn-primary]="tab === 'overview'" (click)="tab = 'overview'; loadDashboard()">Overview</button>
        <button class="btn btn-outline" [class.btn-primary]="tab === 'users'" (click)="tab = 'users'; loadUsers()">Doctors &amp; Patients</button>
        <button *ngIf="tab === 'overview' && data" class="btn btn-outline" (click)="exportCsv()">Export CSV</button>
      </div>
    </div>

    <!-- Overview Tab -->
    <ng-container *ngIf="tab === 'overview'">
      <div *ngIf="loading" class="spinner"></div>

      <ng-container *ngIf="!loading && data">
        <div class="grid-4" style="margin-bottom: 1.25rem;">
          <div class="card"><div class="kpi-label">Total Patients</div><div class="kpi-val">{{ data.kpis.totalPatients }}</div></div>
          <div class="card"><div class="kpi-label">Active Doctors</div><div class="kpi-val">{{ data.kpis.totalDoctors }}</div></div>
          <div class="card"><div class="kpi-label">Today's Appointments</div><div class="kpi-val">{{ data.kpis.todayAppointments }}</div></div>
          <div class="card"><div class="kpi-label">Total Revenue</div><div class="kpi-val">₹{{ data.kpis.totalRevenue }}</div></div>
        </div>

        <div class="grid-2" style="margin-bottom: 1.25rem;">
          <!-- 7-Day Appointments Bar Chart (live API data) -->
          <div class="card">
            <h3>Appointments — Last 7 Days</h3>
            <div class="bar-chart" *ngIf="data.appointmentsLast7Days.length; else noChart">
              <div class="bar-col" *ngFor="let d of data.appointmentsLast7Days">
                <div class="bar-count">{{ d.count }}</div>
                <div class="bar-fill" [style.height.%]="barHeight(d.count)"></div>
                <div class="bar-label">{{ d.day_label }}</div>
              </div>
            </div>
            <ng-template #noChart><div class="empty-state">No appointments in the last 7 days.</div></ng-template>
          </div>

          <!-- Department Breakdown -->
          <div class="card">
            <h3>Appointments by Department</h3>
            <div class="dept-list">
              <div class="dept-row" *ngFor="let dept of data.byDepartment">
                <div class="dept-name">{{ dept.department }}</div>
                <div class="dept-bar-bg">
                  <div class="dept-bar-fill" [style.width.%]="deptWidth(dept.count)"></div>
                </div>
                <div class="dept-count">{{ dept.count }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <h3>Latest Appointments</h3>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>
                  <tr *ngFor="let a of data.latestAppointments">
                    <td>{{ a.patient_name }}</td>
                    <td>{{ a.doctor_name }}</td>
                    <td>{{ a.appointment_date }} {{ a.slot_time.slice(0,5) }}</td>
                    <td><span class="badge badge-info">{{ a.status }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h3>Low-Stock &amp; Expired Medicine Alerts</h3>
            <div class="table-wrap" *ngIf="data.lowStockMedicines.length; else allOk">
              <table>
                <thead><tr><th>Medicine</th><th>Stock</th><th>Expiry</th></tr></thead>
                <tbody>
                  <tr *ngFor="let m of data.lowStockMedicines">
                    <td><strong>{{ m.name }}</strong></td>
                    <td><span class="badge badge-danger">{{ m.stock }}</span></td>
                    <td>
                      {{ m.expiry_date }}
                      <span *ngIf="m.is_expired" class="badge badge-danger">Expired</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #allOk><div class="empty-state">All medicines are well stocked!</div></ng-template>
          </div>
        </div>
      </ng-container>
    </ng-container>

    <!-- Users Management Tab -->
    <ng-container *ngIf="tab === 'users'">
      <div class="card" style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <input class="form-control" style="max-width:240px;" [(ngModel)]="userSearch" (keyup.enter)="loadUsers()" placeholder="Search name, email...">
          <select class="form-control" style="max-width:160px;" [(ngModel)]="userRoleFilter" (change)="loadUsers()">
            <option value="">All Roles</option>
            <option value="DOCTOR">Doctors</option>
            <option value="PATIENT">Patients</option>
            <option value="PHARMACIST">Pharmacists</option>
          </select>
          <button class="btn btn-outline btn-sm" (click)="loadUsers()">Filter</button>
        </div>
        <button class="btn btn-primary btn-sm" (click)="staffModal = true">+ Add Doctor / Pharmacist</button>
      </div>

      <div class="card">
        <div *ngIf="loadingUsers" class="spinner"></div>
        <div class="table-wrap" *ngIf="!loadingUsers">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Details</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of users">
                <td><strong>{{ u.name }}</strong><br><span class="muted">{{ u.phone }}</span></td>
                <td>{{ u.email }}</td>
                <td><span class="badge badge-neutral">{{ u.role }}</span></td>
                <td>
                  <span *ngIf="u.role === 'DOCTOR'">{{ u.specialization }} (₹{{ u.consultation_fee }})</span>
                  <span *ngIf="u.role === 'PATIENT'">{{ u.age ? u.age + 'y' : '' }} {{ u.blood_group || '' }}</span>
                </td>
                <td>
                  <span class="badge" [ngClass]="u.is_active ? 'badge-success' : 'badge-danger'">
                    {{ u.is_active ? 'Active' : 'Deactivated' }}
                  </span>
                </td>
                <td>
                  <button *ngIf="u.role !== 'ADMIN'" class="btn btn-outline btn-sm" (click)="toggleUser(u)">
                    {{ u.is_active ? 'Deactivate' : 'Activate' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>

    <!-- Add Staff Modal -->
    <div class="modal-backdrop" *ngIf="staffModal" (click)="staffModal = false">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <h3 style="margin-top:0;">Add Doctor or Pharmacist</h3>
        <div class="form-group">
          <label>Role</label>
          <select class="form-control" [(ngModel)]="staffForm.role">
            <option value="DOCTOR">Doctor</option>
            <option value="PHARMACIST">Pharmacist</option>
          </select>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Name *</label><input class="form-control" [(ngModel)]="staffForm.name"></div>
          <div class="form-group"><label>Phone (10 digits) *</label><input class="form-control" [(ngModel)]="staffForm.phone"></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Email *</label><input class="form-control" [(ngModel)]="staffForm.email"></div>
          <div class="form-group"><label>Password *</label><input class="form-control" type="password" [(ngModel)]="staffForm.password"></div>
        </div>
        <ng-container *ngIf="staffForm.role === 'DOCTOR'">
          <div class="grid-2">
            <div class="form-group"><label>Specialization</label><input class="form-control" [(ngModel)]="staffForm.specialization"></div>
            <div class="form-group"><label>Consultation Fee (₹)</label><input class="form-control" type="number" [(ngModel)]="staffForm.consultation_fee"></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label>Qualifications</label><input class="form-control" [(ngModel)]="staffForm.qualifications"></div>
            <div class="form-group"><label>Experience (years)</label><input class="form-control" type="number" [(ngModel)]="staffForm.experience_years"></div>
          </div>
        </ng-container>
        <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
          <button class="btn btn-outline" (click)="staffModal = false">Cancel</button>
          <button class="btn btn-primary" (click)="createStaff()">Create Account</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.82rem; margin: 0; }
    .kpi-label { font-size: 0.8rem; color: var(--text-muted); font-weight: 600; }
    .kpi-val { font-size: 1.75rem; font-weight: 700; margin-top: 0.25rem; }

    .bar-chart { display: flex; align-items: flex-end; gap: 0.75rem; height: 180px; padding-top: 1rem; }
    .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
    .bar-fill { width: 100%; max-width: 36px; background: var(--primary); border-radius: 6px 6px 0 0; min-height: 6px; transition: height 0.3s ease; }
    .bar-count { font-size: 0.75rem; font-weight: 600; margin-bottom: 0.25rem; }
    .bar-label { font-size: 0.75rem; color: var(--text-muted); margin-top: 0.35rem; }

    .dept-list { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 0.75rem; }
    .dept-row { display: grid; grid-template-columns: 140px 1fr 36px; align-items: center; gap: 0.65rem; font-size: 0.85rem; }
    .dept-bar-bg { height: 10px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .dept-bar-fill { height: 100%; background: var(--primary); border-radius: 999px; }
    .dept-count { font-weight: 700; text-align: right; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  tab: 'overview' | 'users' = 'overview';
  loading = true;
  data: any = null;

  loadingUsers = false;
  users: any[] = [];
  userSearch = '';
  userRoleFilter = '';

  staffModal = false;
  staffForm: any = {
    role: 'DOCTOR', name: '', email: '', password: '', phone: '',
    specialization: 'Cardiologist', qualifications: 'MBBS, MD', experience_years: 5, consultation_fee: 700
  };

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.loadDashboard();
  }

  loadDashboard() {
    this.loading = true;
    this.api.getAdminDashboard().subscribe({
      next: res => { this.data = res; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load admin overview'); }
    });
  }

  barHeight(count: number): number {
    const max = Math.max(...(this.data?.appointmentsLast7Days || []).map((d: any) => d.count), 1);
    return Math.round((count / max) * 100);
  }

  deptWidth(count: number): number {
    const max = Math.max(...(this.data?.byDepartment || []).map((d: any) => d.count), 1);
    return Math.round((count / max) * 100);
  }

  exportCsv() {
    if (!this.data?.latestAppointments) return;
    const rows = [
      ['ID', 'Patient', 'Doctor', 'Specialization', 'Date', 'Slot', 'Status'],
      ...this.data.latestAppointments.map((a: any) => [
        a.id, a.patient_name, a.doctor_name, a.specialization, a.appointment_date, a.slot_time, a.status
      ])
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medicare_appointments_report.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  loadUsers() {
    this.loadingUsers = true;
    this.api.getAdminUsers({ search: this.userSearch, role: this.userRoleFilter, limit: 50 }).subscribe({
      next: res => { this.users = res.data; this.loadingUsers = false; },
      error: () => { this.loadingUsers = false; this.toast.error('Failed to load users'); }
    });
  }

  toggleUser(u: any) {
    this.api.toggleUserActive(u.id).subscribe({
      next: res => {
        u.is_active = res.is_active;
        this.toast.success(res.message);
      },
      error: err => this.toast.error(err.error?.message || 'Action failed')
    });
  }

  createStaff() {
    this.api.createStaff(this.staffForm).subscribe({
      next: () => {
        this.toast.success('Account created!');
        this.staffModal = false;
        this.loadUsers();
      },
      error: err => this.toast.error(err.error?.message || 'Failed to create account')
    });
  }
}

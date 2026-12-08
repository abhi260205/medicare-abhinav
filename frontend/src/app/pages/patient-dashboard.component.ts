import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Namaste, {{ userName }}</h2>
        <p class="muted">Here's your health summary for today</p>
      </div>
      <a routerLink="/doctors" class="btn btn-primary">+ Book Appointment</a>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <ng-container *ngIf="!loading && data">
      <div class="grid-4 kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Upcoming</div>
          <div class="kpi-val">{{ data.kpis.upcomingAppointments }}</div>
          <div class="kpi-sub">appointments</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Prescriptions</div>
          <div class="kpi-val">{{ data.kpis.activePrescriptions }}</div>
          <div class="kpi-sub">total active</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Lab Reports</div>
          <div class="kpi-val">{{ data.kpis.labReportsReady }}</div>
          <div class="kpi-sub">ready to download</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Medicines</div>
          <div class="kpi-val">₹{{ data.kpis.medicineSpendThisMonth }}</div>
          <div class="kpi-sub">this month</div>
        </div>
      </div>

      <div class="grid-2 mid-grid">
        <div class="card">
          <h3>Next Appointment</h3>
          <div *ngIf="data.nextAppointment; else noNext" class="next-appt">
            <div class="doc-avatar">{{ data.nextAppointment.doctor_name[4] || 'D' }}</div>
            <div class="next-info">
              <div class="doc-name">{{ data.nextAppointment.doctor_name }}</div>
              <div class="muted">{{ data.nextAppointment.specialization }} • {{ data.nextAppointment.appointment_date }} at {{ data.nextAppointment.slot_time.slice(0,5) }}</div>
              <div class="next-actions">
                <a routerLink="/appointments" class="btn btn-primary btn-sm">View / Reschedule</a>
                <button class="btn btn-outline btn-sm" (click)="cancelNext(data.nextAppointment.id)">Cancel</button>
              </div>
            </div>
          </div>
          <ng-template #noNext>
            <div class="empty-state">No upcoming appointments. <a routerLink="/doctors">Find a doctor</a></div>
          </ng-template>
        </div>

        <div class="card">
          <h3>Quick Actions</h3>
          <div class="quick-grid">
            <a routerLink="/doctors" class="btn btn-primary">+ Book Appointment</a>
            <a routerLink="/lab-tests" class="btn btn-outline">🧪 Book Lab Test</a>
            <a routerLink="/pharmacy" class="btn btn-outline">💊 Order Medicine</a>
            <a routerLink="/prescriptions" class="btn btn-outline">📋 My Prescriptions</a>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Recent Visits &amp; Prescriptions</h3>
          <a routerLink="/appointments">View all →</a>
        </div>
        <div class="table-wrap" *ngIf="data.recentVisits?.length; else noVisits">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Doctor</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let v of data.recentVisits">
                <td>{{ v.appointment_date }} ({{ v.slot_time.slice(0,5) }})</td>
                <td><strong>{{ v.doctor_name }}</strong><br><span class="muted">{{ v.specialization }}</span></td>
                <td>{{ v.reason || 'General Consultation' }}</td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-info': v.status === 'CONFIRMED',
                    'badge-success': v.status === 'COMPLETED',
                    'badge-danger': v.status === 'CANCELLED',
                    'badge-warning': v.status === 'NO_SHOW'
                  }">{{ v.status }}</span>
                </td>
                <td>
                  <a *ngIf="v.prescription_id" routerLink="/prescriptions" class="btn btn-outline btn-sm">View Rx</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noVisits>
          <div class="empty-state">No visits recorded yet.</div>
        </ng-template>
      </div>
    </ng-container>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.85rem; margin: 0; }
    .kpi-grid, .mid-grid { margin-bottom: 1.25rem; }
    .kpi-label { font-size: 0.8rem; color: var(--text-muted); font-weight: 600; }
    .kpi-val { font-size: 1.75rem; font-weight: 700; margin: 0.25rem 0; color: var(--text); }
    .kpi-sub { font-size: 0.78rem; color: var(--primary); font-weight: 500; }
    .next-appt { display: flex; gap: 1rem; align-items: flex-start; margin-top: 0.75rem; }
    .doc-avatar { width: 48px; height: 48px; border-radius: 50%; background: var(--primary); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; flex-shrink: 0; }
    .doc-name { font-weight: 700; font-size: 1rem; }
    .next-actions { display: flex; gap: 0.5rem; margin-top: 0.75rem; }
    .quick-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; margin-top: 0.75rem; }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
    .card-header h3 { margin: 0; }
  `]
})
export class PatientDashboardComponent implements OnInit {
  loading = true;
  data: any = null;
  userName = '';

  constructor(private api: ApiService, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.userName = this.auth.currentUser?.name?.split(' ')[0] || 'Patient';
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getPatientDashboard().subscribe({
      next: res => { this.data = res; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load dashboard'); }
    });
  }

  cancelNext(id: number) {
    if (!confirm('Cancel this appointment?')) return;
    this.api.updateAppointmentStatus(id, 'CANCELLED').subscribe({
      next: () => { this.toast.success('Appointment cancelled'); this.load(); },
      error: err => this.toast.error(err.error?.message || 'Could not cancel')
    });
  }
}

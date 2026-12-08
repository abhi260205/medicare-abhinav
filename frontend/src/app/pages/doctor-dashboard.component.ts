import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Welcome, {{ doctorName }}</h2>
        <p class="muted">Today's patient queue &amp; consultation summary</p>
      </div>
      <a routerLink="/appointments" class="btn btn-outline">All Appointments</a>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <ng-container *ngIf="!loading && data">
      <div class="grid-4" style="margin-bottom: 1.25rem;">
        <div class="card"><div class="kpi-label">Today's Queue</div><div class="kpi-val">{{ data.kpis.todayTotal }}</div></div>
        <div class="card"><div class="kpi-label">Pending</div><div class="kpi-val">{{ data.kpis.todayPending }}</div></div>
        <div class="card"><div class="kpi-label">Completed Today</div><div class="kpi-val">{{ data.kpis.todayCompleted }}</div></div>
        <div class="card"><div class="kpi-label">Total Patients</div><div class="kpi-val">{{ data.kpis.totalPatients }}</div></div>
      </div>

      <div class="card">
        <h3>Today's Queue (in slot order)</h3>
        <div class="table-wrap" *ngIf="data.todaysQueue?.length; else emptyQueue">
          <table>
            <thead>
              <tr>
                <th>Slot</th>
                <th>Patient</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let q of data.todaysQueue">
                <td><strong>{{ q.slot_time.slice(0,5) }}</strong></td>
                <td>{{ q.patient_name }}<br><span class="muted">{{ q.patient_age ? q.patient_age + 'y' : '' }} {{ q.patient_gender || '' }}</span></td>
                <td>{{ q.reason || 'Consultation' }}</td>
                <td>
                  <span class="badge" [ngClass]="{
                    'badge-info': q.status === 'CONFIRMED',
                    'badge-success': q.status === 'COMPLETED',
                    'badge-danger': q.status === 'CANCELLED',
                    'badge-warning': q.status === 'NO_SHOW'
                  }">{{ q.status }}</span>
                </td>
                <td class="actions-cell">
                  <button *ngIf="q.status === 'CONFIRMED'" class="btn btn-primary btn-sm" (click)="mark(q.id, 'COMPLETED')">Mark Complete</button>
                  <button *ngIf="q.status === 'CONFIRMED'" class="btn btn-outline btn-sm" (click)="mark(q.id, 'NO_SHOW')">No-show</button>
                  <a *ngIf="!q.prescription_id && q.status !== 'CANCELLED' && q.status !== 'NO_SHOW'"
                     [routerLink]="['/prescriptions']"
                     [queryParams]="{ appointmentId: q.id, patientName: q.patient_name }"
                     class="btn btn-outline btn-sm">Write Rx</a>
                  <span *ngIf="q.prescription_id" class="badge badge-success">Rx Written</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #emptyQueue>
          <div class="empty-state">No appointments scheduled for today.</div>
        </ng-template>
      </div>
    </ng-container>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.85rem; margin: 0; }
    .kpi-label { font-size: 0.8rem; color: var(--text-muted); font-weight: 600; }
    .kpi-val { font-size: 1.75rem; font-weight: 700; margin-top: 0.25rem; }
    .actions-cell { display: flex; gap: 0.4rem; flex-wrap: wrap; }
  `]
})
export class DoctorDashboardComponent implements OnInit {
  loading = true;
  data: any = null;
  doctorName = '';

  constructor(private api: ApiService, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.doctorName = this.auth.currentUser?.name || 'Doctor';
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getDoctorDashboard().subscribe({
      next: res => { this.data = res; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load doctor dashboard'); }
    });
  }

  mark(id: number, status: string) {
    this.api.updateAppointmentStatus(id, status).subscribe({
      next: () => { this.toast.success(`Marked as ${status}`); this.load(); },
      error: err => this.toast.error(err.error?.message || 'Action failed')
    });
  }
}

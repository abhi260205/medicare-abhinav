import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-head">
      <h2>Appointments</h2>
      <a *ngIf="role === 'PATIENT'" routerLink="/doctors" class="btn btn-primary">+ Book New</a>
    </div>

    <div class="card" style="margin-bottom: 1rem;">
      <div class="toolbar">
        <div class="tabs">
          <button class="tab" [class.active]="filter === 'all'" (click)="setFilter('all')">All</button>
          <button class="tab" [class.active]="filter === 'upcoming'" (click)="setFilter('upcoming')">Upcoming</button>
          <button class="tab" [class.active]="filter === 'past'" (click)="setFilter('past')">Past</button>
          <button *ngIf="role === 'DOCTOR'" class="tab" [class.active]="filter === 'today'" (click)="setFilter('today')">Today's Queue</button>
        </div>
        <input class="form-control search-box" [(ngModel)]="search" (keyup.enter)="load()" placeholder="Search doctor, patient, reason...">
      </div>
    </div>

    <div class="card">
      <div *ngIf="loading" class="spinner"></div>
      <div class="table-wrap" *ngIf="!loading && appointments.length > 0">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Date &amp; Slot</th>
              <th>Doctor</th>
              <th>Patient</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let a of appointments">
              <td>#{{ a.id }}</td>
              <td><strong>{{ a.appointment_date }}</strong><br><span class="muted">{{ a.slot_time.slice(0,5) }}</span></td>
              <td>{{ a.doctor_name }}<br><span class="muted">{{ a.specialization }}</span></td>
              <td>{{ a.patient_name }}</td>
              <td>{{ a.reason || '-' }}</td>
              <td>
                <span class="badge" [ngClass]="{
                  'badge-info': a.status === 'CONFIRMED',
                  'badge-success': a.status === 'COMPLETED',
                  'badge-danger': a.status === 'CANCELLED',
                  'badge-warning': a.status === 'NO_SHOW'
                }">{{ a.status }}</span>
              </td>
              <td class="actions-cell">
                <button *ngIf="(role === 'PATIENT' || role === 'ADMIN') && a.status === 'CONFIRMED'"
                        class="btn btn-outline btn-sm" (click)="openReschedule(a)">Reschedule</button>
                <button *ngIf="(role === 'PATIENT' || role === 'ADMIN') && a.status === 'CONFIRMED'"
                        class="btn btn-danger btn-sm" (click)="updateStatus(a.id, 'CANCELLED')">Cancel</button>

                <button *ngIf="(role === 'DOCTOR' || role === 'ADMIN') && a.status === 'CONFIRMED'"
                        class="btn btn-primary btn-sm" (click)="updateStatus(a.id, 'COMPLETED')">Complete</button>
                <button *ngIf="(role === 'DOCTOR' || role === 'ADMIN') && a.status === 'CONFIRMED'"
                        class="btn btn-outline btn-sm" (click)="updateStatus(a.id, 'NO_SHOW')">No-show</button>
                <a *ngIf="role === 'DOCTOR' && !a.prescription_id && a.status !== 'CANCELLED' && a.status !== 'NO_SHOW'"
                   [routerLink]="['/prescriptions']"
                   [queryParams]="{ appointmentId: a.id, patientName: a.patient_name }"
                   class="btn btn-outline btn-sm">Write Rx</a>
                <a *ngIf="a.prescription_id" routerLink="/prescriptions" class="btn btn-outline btn-sm">View Rx</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loading && appointments.length === 0" class="empty-state">
        No appointments found.
      </div>
    </div>

    <!-- Reschedule Modal -->
    <div class="modal-backdrop" *ngIf="rescheduleAppt" (click)="rescheduleAppt = null">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <h3 style="margin-top:0;">Reschedule Appointment #{{ rescheduleAppt.id }}</h3>
        <div class="form-group">
          <label>New Date</label>
          <input class="form-control" type="date" [min]="minDate" [(ngModel)]="newDate" (change)="loadRescheduleSlots()">
        </div>
        <div class="form-group">
          <label>Pick Available Slot</label>
          <div class="slots-grid" *ngIf="rescheduleSlots.length > 0">
            <button *ngFor="let s of rescheduleSlots" type="button" class="slot-btn"
                    [disabled]="!s.available" [class.selected]="newSlot === s.time"
                    (click)="newSlot = s.time">
              {{ s.label }}
            </button>
          </div>
          <div *ngIf="rescheduleSlots.length === 0" class="muted">No slots available on this date.</div>
        </div>
        <div style="display:flex; gap:0.5rem; justify-content:flex-end; margin-top:1rem;">
          <button class="btn btn-outline" (click)="rescheduleAppt = null">Close</button>
          <button class="btn btn-primary" [disabled]="!newSlot" (click)="confirmReschedule()">Save New Slot</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.8rem; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .tabs { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .tab { padding: 0.45rem 0.9rem; border-radius: 8px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-weight: 600; font-size: 0.85rem; }
    .tab.active { background: var(--primary); color: #fff; border-color: var(--primary); }
    .search-box { max-width: 280px; }
    .actions-cell { display: flex; gap: 0.35rem; flex-wrap: wrap; }
    .slots-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-top: 0.4rem; }
    .slot-btn { padding: 0.45rem; border: 1px solid var(--primary); border-radius: 8px; background: #fff; color: var(--primary); font-weight: 600; font-size: 0.8rem; cursor: pointer; }
    .slot-btn.selected { background: var(--primary); color: #fff; }
    .slot-btn:disabled { border-color: var(--border); background: #f1f5f9; color: #94a3b8; cursor: not-allowed; }
  `]
})
export class AppointmentsComponent implements OnInit {
  role = '';
  loading = true;
  appointments: any[] = [];
  filter = 'all';
  search = '';

  rescheduleAppt: any = null;
  minDate = new Date().toISOString().slice(0, 10);
  newDate = '';
  newSlot = '';
  rescheduleSlots: any[] = [];

  constructor(private api: ApiService, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.role = this.auth.currentUser?.role || '';
    if (this.role === 'DOCTOR') this.filter = 'today';
    this.load();
  }

  setFilter(f: string) {
    this.filter = f;
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getAppointments({ filter: this.filter, search: this.search, limit: 30 }).subscribe({
      next: res => { this.appointments = res.data; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load appointments'); }
    });
  }

  updateStatus(id: number, status: string) {
    this.api.updateAppointmentStatus(id, status).subscribe({
      next: () => { this.toast.success(`Appointment marked ${status}`); this.load(); },
      error: err => this.toast.error(err.error?.message || 'Status update failed')
    });
  }

  openReschedule(a: any) {
    this.rescheduleAppt = a;
    this.newDate = a.appointment_date >= this.minDate ? a.appointment_date : this.minDate;
    this.newSlot = '';
    this.loadRescheduleSlots();
  }

  loadRescheduleSlots() {
    if (!this.rescheduleAppt) return;
    this.newSlot = '';
    this.api.getDoctorSlots(this.rescheduleAppt.doctor_id, this.newDate).subscribe({
      next: res => this.rescheduleSlots = res.slots || [],
      error: () => this.rescheduleSlots = []
    });
  }

  confirmReschedule() {
    if (!this.rescheduleAppt || !this.newSlot) return;
    this.api.rescheduleAppointment(this.rescheduleAppt.id, {
      appointment_date: this.newDate,
      slot_time: this.newSlot
    }).subscribe({
      next: () => {
        this.toast.success('Appointment rescheduled!');
        this.rescheduleAppt = null;
        this.load();
      },
      error: err => this.toast.error(err.error?.message || 'Reschedule failed')
    });
  }
}

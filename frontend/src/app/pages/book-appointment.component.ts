import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-book-appointment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div style="margin-bottom: 1rem;">
      <a routerLink="/doctors">← Back to Doctors</a>
    </div>

    <div *ngIf="loadingDoc" class="spinner"></div>

    <div *ngIf="confirmedAppt" class="card confirm-card">
      <div class="badge badge-success" style="margin-bottom: 0.75rem;">Booking Confirmed</div>
      <h2 style="margin:0 0 0.5rem;">Appointment #{{ confirmedAppt.id }} Confirmed!</h2>
      <p class="muted">
        <strong>{{ confirmedAppt.doctor_name }}</strong> ({{ confirmedAppt.specialization }})<br>
        Date: <strong>{{ confirmedAppt.appointment_date }}</strong> at <strong>{{ confirmedAppt.slot_time.slice(0,5) }}</strong><br>
        Consultation Fee: <strong>₹{{ confirmedAppt.consultation_fee }}</strong>
      </p>
      <div style="margin-top: 1rem; display:flex; gap:0.75rem;">
        <a routerLink="/appointments" class="btn btn-primary">Go to My Appointments</a>
        <a routerLink="/patient" class="btn btn-outline">Dashboard</a>
      </div>
    </div>

    <div class="card" *ngIf="!loadingDoc && doctor && !confirmedAppt">
      <h2 style="margin:0 0 0.25rem;">Book Appointment — {{ doctor.name }}</h2>
      <p class="muted" style="margin-bottom: 1.25rem;">{{ doctor.specialization }} • Fee: ₹{{ doctor.consultation_fee }} • Live slots from backend</p>

      <div class="grid-2">
        <div>
          <div class="form-group">
            <label>1. Select Date</label>
            <input class="form-control" type="date" [min]="minDate" [(ngModel)]="selectedDate" (change)="loadSlots()">
          </div>

          <div class="form-group">
            <label>3. Reason for Visit / Symptoms</label>
            <textarea class="form-control" rows="3" [(ngModel)]="reason" placeholder="e.g. Chest discomfort since 2 days..."></textarea>
          </div>
        </div>

        <div>
          <label style="display:block; font-size:0.825rem; font-weight:600; margin-bottom:0.5rem;">
            2. Available Slots — {{ selectedDate }}
          </label>
          <div *ngIf="loadingSlots" class="spinner"></div>
          <div *ngIf="!loadingSlots && slotsInfo?.isOffDay" class="empty-state">
            Doctor is off on this day. Please pick another date.
          </div>
          <div *ngIf="!loadingSlots && !slotsInfo?.isOffDay && slots.length === 0" class="empty-state">
            No slots available for this date.
          </div>
          <div class="slots-grid" *ngIf="!loadingSlots && slots.length > 0">
            <button *ngFor="let s of slots"
                    type="button"
                    class="slot-btn"
                    [disabled]="!s.available"
                    [class.selected]="selectedSlot === s.time"
                    (click)="selectedSlot = s.time">
              <span>{{ s.label }}</span>
              <span *ngIf="!s.available" class="slot-tag">{{ s.reason }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="summary-bar" *ngIf="selectedSlot">
        <div>
          <strong>Summary:</strong> {{ doctor.name }} • {{ selectedDate }} at {{ selectedSlot.slice(0,5) }} • ₹{{ doctor.consultation_fee }}
        </div>
        <button class="btn btn-primary" [disabled]="submitting" (click)="confirmBooking()">
          {{ submitting ? 'Booking...' : 'Confirm Booking →' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-muted); font-size: 0.9rem; }
    .slots-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
    .slot-btn {
      padding: 0.55rem 0.5rem; border: 1px solid var(--primary); border-radius: 8px;
      background: #fff; color: var(--primary); font-weight: 600; font-size: 0.82rem;
      cursor: pointer; display: flex; flex-direction: column; align-items: center;
    }
    .slot-btn.selected { background: var(--primary); color: #fff; }
    .slot-btn:disabled { border-color: var(--border); background: #f1f5f9; color: #94a3b8; cursor: not-allowed; }
    .slot-tag { font-size: 0.68rem; font-weight: 500; }
    .summary-bar {
      margin-top: 1.5rem; background: var(--sidebar-bg); color: #fff;
      padding: 1rem 1.25rem; border-radius: 10px;
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;
    }
    .confirm-card { border-left: 5px solid var(--success); }
    @media (max-width: 640px) { .slots-grid { grid-template-columns: repeat(2, 1fr); } }
  `]
})
export class BookAppointmentComponent implements OnInit {
  doctorId!: number;
  doctor: any = null;
  loadingDoc = true;
  loadingSlots = false;
  submitting = false;

  minDate = '';
  selectedDate = '';
  slotsInfo: any = null;
  slots: any[] = [];
  selectedSlot = '';
  reason = '';
  confirmedAppt: any = null;

  constructor(private route: ActivatedRoute, private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    const today = new Date();
    this.minDate = today.toISOString().slice(0, 10);
    this.selectedDate = this.minDate;

    this.doctorId = Number(this.route.snapshot.paramMap.get('doctorId'));
    this.api.getDoctorById(this.doctorId).subscribe({
      next: res => {
        this.doctor = res.doctor;
        this.loadingDoc = false;
        this.loadSlots();
      },
      error: () => { this.loadingDoc = false; this.toast.error('Doctor not found'); }
    });
  }

  loadSlots() {
    this.selectedSlot = '';
    this.loadingSlots = true;
    this.api.getDoctorSlots(this.doctorId, this.selectedDate).subscribe({
      next: res => {
        this.slotsInfo = res;
        this.slots = res.slots || [];
        this.loadingSlots = false;
      },
      error: () => { this.loadingSlots = false; this.toast.error('Failed to fetch slots'); }
    });
  }

  confirmBooking() {
    if (!this.selectedSlot) return;
    this.submitting = true;
    this.api.bookAppointment({
      doctor_id: this.doctorId,
      appointment_date: this.selectedDate,
      slot_time: this.selectedSlot,
      reason: this.reason
    }).subscribe({
      next: res => {
        this.submitting = false;
        this.confirmedAppt = res.appointment;
        this.toast.success('Appointment booked!');
      },
      error: err => {
        this.submitting = false;
        this.toast.error(err.error?.message || 'Booking failed');
        this.loadSlots();
      }
    });
  }
}

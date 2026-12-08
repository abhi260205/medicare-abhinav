import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-lab-tests',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Diagnostic Lab Tests</h2>
        <p class="muted">Book lab tests, track sample status &amp; download reports</p>
      </div>
      <div style="display:flex; gap:0.5rem;">
        <button class="btn btn-outline" [class.btn-primary]="tab === 'tests'" (click)="tab = 'tests'">Available Tests</button>
        <button class="btn btn-outline" [class.btn-primary]="tab === 'bookings'" (click)="tab = 'bookings'; loadBookings()">
          {{ role === 'PATIENT' ? 'My Lab Bookings' : 'All Lab Bookings' }}
        </button>
      </div>
    </div>

    <div *ngIf="tab === 'tests'">
      <div *ngIf="loadingTests" class="spinner"></div>
      <div class="grid-3" *ngIf="!loadingTests">
        <div class="card" *ngFor="let t of tests">
          <h3 style="margin:0 0 0.3rem;">{{ t.name }}</h3>
          <p class="muted">{{ t.description }}</p>
          <div style="margin: 0.75rem 0; font-size:0.9rem;">
            <strong>₹{{ t.price }}</strong> • Report in {{ t.turnaround_hours }} hrs
          </div>
          <button *ngIf="role === 'PATIENT'" class="btn btn-primary btn-sm" (click)="bookTest(t.id)">Book Test</button>
        </div>
      </div>
    </div>

    <div class="card" *ngIf="tab === 'bookings'">
      <div *ngIf="loadingBookings" class="spinner"></div>
      <div class="table-wrap" *ngIf="!loadingBookings && bookings.length > 0">
        <table>
          <thead>
            <tr>
              <th>Booking #</th>
              <th>Test</th>
              <th *ngIf="role !== 'PATIENT'">Patient</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let b of bookings">
              <td>#{{ b.id }}</td>
              <td><strong>{{ b.test_name }}</strong><br><span class="muted">₹{{ b.price }}</span></td>
              <td *ngIf="role !== 'PATIENT'">{{ b.patient_name }}</td>
              <td>{{ b.booking_date }}</td>
              <td>
                <span class="badge" [ngClass]="{
                  'badge-info': b.status === 'BOOKED',
                  'badge-warning': b.status === 'SAMPLE_COLLECTED',
                  'badge-success': b.status === 'REPORT_READY'
                }">{{ b.status }}</span>
              </td>
              <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                <button *ngIf="b.status === 'REPORT_READY'" class="btn btn-primary btn-sm" (click)="viewReport(b.id)">Download Report</button>
                <button *ngIf="role === 'ADMIN' && b.status === 'BOOKED'" class="btn btn-outline btn-sm" (click)="advanceStatus(b.id, 'SAMPLE_COLLECTED')">Mark Sample Collected</button>
                <button *ngIf="role === 'ADMIN' && b.status !== 'REPORT_READY'" class="btn btn-outline btn-sm" (click)="advanceStatus(b.id, 'REPORT_READY')">Upload / Mark Ready</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loadingBookings && bookings.length === 0" class="empty-state">No lab bookings yet.</div>
    </div>

    <!-- Report Modal -->
    <div class="modal-backdrop" *ngIf="reportModal" (click)="reportModal = null">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <h3 style="margin-top:0;">MediCare Diagnostic Report</h3>
        <p><strong>Test:</strong> {{ reportModal.test_name }}<br>
           <strong>Patient:</strong> {{ reportModal.patient_name }}<br>
           <strong>Date:</strong> {{ reportModal.booking_date }}<br>
           <strong>Verified By:</strong> {{ reportModal.verified_by }}</p>
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:0.85rem; border-radius:8px;">
          {{ reportModal.summary }}
        </div>
        <div style="margin-top:1rem; display:flex; justify-content:flex-end; gap:0.5rem;">
          <button class="btn btn-outline" (click)="printReport()">Print / Save PDF</button>
          <button class="btn btn-primary" (click)="reportModal = null">Close</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.84rem; margin: 0; }
  `]
})
export class LabTestsComponent implements OnInit {
  role = '';
  tab: 'tests' | 'bookings' = 'tests';
  loadingTests = true;
  loadingBookings = false;
  tests: any[] = [];
  bookings: any[] = [];
  reportModal: any = null;

  constructor(private api: ApiService, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.role = this.auth.currentUser?.role || '';
    this.api.getLabTests().subscribe({
      next: res => { this.tests = res.data; this.loadingTests = false; },
      error: () => { this.loadingTests = false; this.toast.error('Failed to load lab tests'); }
    });
  }

  bookTest(lab_test_id: number) {
    this.api.bookLabTest({ lab_test_id }).subscribe({
      next: () => {
        this.toast.success('Lab test booked!');
        this.tab = 'bookings';
        this.loadBookings();
      },
      error: err => this.toast.error(err.error?.message || 'Booking failed')
    });
  }

  loadBookings() {
    this.loadingBookings = true;
    this.api.getLabBookings({ limit: 30 }).subscribe({
      next: res => { this.bookings = res.data; this.loadingBookings = false; },
      error: () => { this.loadingBookings = false; this.toast.error('Failed to load bookings'); }
    });
  }

  advanceStatus(id: number, status: string) {
    this.api.updateLabBookingStatus(id, status).subscribe({
      next: () => { this.toast.success(`Status updated to ${status}`); this.loadBookings(); },
      error: err => this.toast.error(err.error?.message || 'Update failed')
    });
  }

  viewReport(id: number) {
    this.api.getLabReport(id).subscribe({
      next: res => this.reportModal = res.report,
      error: err => this.toast.error(err.error?.message || 'Could not load report')
    });
  }

  printReport() {
    window.print();
  }
}

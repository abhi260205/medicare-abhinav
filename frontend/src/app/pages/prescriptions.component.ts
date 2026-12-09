import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-prescriptions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head no-print">
      <h2>Prescriptions</h2>
      <div style="display:flex; gap:0.5rem;">
        <input class="form-control" style="max-width:240px;" [(ngModel)]="search" (keyup.enter)="load()" placeholder="Search doctor, patient...">
        <button class="btn btn-outline" (click)="load()">Search</button>
      </div>
    </div>

    <!-- Doctor: Create Prescription Form -->
    <div class="card no-print" *ngIf="role === 'DOCTOR' && appointmentId" style="margin-bottom: 1.25rem; border-left: 4px solid var(--primary);">
      <h3 style="margin-top:0;">Write Prescription for Appointment #{{ appointmentId }} ({{ patientName || 'Patient' }})</h3>

      <div *ngFor="let item of rxItems; let i = index" class="rx-row">
        <select class="form-control" [(ngModel)]="item.medicine_id">
          <option [ngValue]="null">Select Medicine *</option>
          <option *ngFor="let m of medicines" [ngValue]="m.id">
            {{ m.name }} (₹{{ m.price }}, Stock: {{ m.stock }})
          </option>
        </select>
        <input class="form-control" [(ngModel)]="item.dose" placeholder="Dose (e.g. 650mg)">
        <input class="form-control" [(ngModel)]="item.frequency" placeholder="Frequency (e.g. Twice daily)">
        <input class="form-control" [(ngModel)]="item.duration" placeholder="Duration (e.g. 5 days)">
        <input class="form-control" type="number" min="1" [(ngModel)]="item.quantity" placeholder="Qty" style="max-width:80px;">
        <button class="btn btn-danger btn-sm" (click)="removeRow(i)" [disabled]="rxItems.length === 1">✕</button>
      </div>

      <div style="margin: 0.75rem 0;">
        <button class="btn btn-outline btn-sm" (click)="addRow()">+ Add Medicine</button>
      </div>

      <div class="form-group">
        <label>Advice / Notes</label>
        <textarea class="form-control" rows="2" [(ngModel)]="notes" placeholder="Drink warm water. Review after 3 days..."></textarea>
      </div>

      <div style="display:flex; gap:0.5rem;">
        <button class="btn btn-primary" [disabled]="saving" (click)="saveRx()">{{ saving ? 'Saving...' : 'Save Prescription' }}</button>
        <button class="btn btn-outline" (click)="clearForm()">Cancel</button>
      </div>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <div *ngIf="!loading && prescriptions.length === 0" class="card empty-state">
      No prescriptions found.
    </div>

    <div class="rx-list" *ngIf="!loading && prescriptions.length > 0">
      <div class="card rx-card" *ngFor="let rx of prescriptions" [class.no-print]="printingRxId !== null && printingRxId !== rx.id">
        <div class="rx-head">
          <div>
            <strong>Rx #{{ rx.id }} — {{ rx.doctor_name }}</strong> ({{ rx.specialization }})<br>
            <span class="muted">Patient: {{ rx.patient_name }} • Date: {{ rx.appointment_date }} • Reason: {{ rx.reason || 'Consultation' }}</span>
          </div>
          <div class="no-print" style="display:flex; gap:0.5rem;">
            <button class="btn btn-outline btn-sm" (click)="printRx(rx.id)">Download / Print PDF</button>
            <button *ngIf="role === 'PATIENT'" class="btn btn-primary btn-sm" (click)="orderMedicines(rx)">Order Medicines →</button>
          </div>
        </div>

        <div class="table-wrap" style="margin-top: 0.75rem;">
          <table>
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Dose</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let it of rx.items">
                <td><strong>{{ it.medicine_name }}</strong></td>
                <td>{{ it.dose }}</td>
                <td>{{ it.frequency }}</td>
                <td>{{ it.duration }}</td>
                <td>{{ it.quantity }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rx-notes" *ngIf="rx.notes">
          <strong>Advice:</strong> {{ rx.notes }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.82rem; }
    .rx-row { display: grid; grid-template-columns: 2fr 1fr 1.2fr 1fr 80px auto; gap: 0.5rem; margin-bottom: 0.5rem; align-items: center; }
    @media (max-width: 820px) { .rx-row { grid-template-columns: 1fr; } }
    .rx-list { display: flex; flex-direction: column; gap: 1rem; }
    .rx-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    .rx-notes { margin-top: 0.75rem; padding: 0.65rem; background: #f8fafc; border-radius: 8px; font-size: 0.875rem; }
  `]
})
export class PrescriptionsComponent implements OnInit {
  role = '';
  loading = true;
  saving = false;
  search = '';
  prescriptions: any[] = [];
  medicines: any[] = [];

  appointmentId: number | null = null;
  patientName = '';
  notes = '';
  rxItems: any[] = [{ medicine_id: null, dose: '', frequency: '', duration: '', quantity: 1 }];
  printingRxId: number | null = null;

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.role = this.auth.currentUser?.role || '';
    this.route.queryParams.subscribe(q => {
      if (q['appointmentId']) {
        this.appointmentId = Number(q['appointmentId']);
        this.patientName = q['patientName'] || '';
        this.loadMedicines();
      }
    });
    this.load();
  }

  loadMedicines() {
    this.api.getMedicines({ limit: 100 }).subscribe({
      next: res => this.medicines = res.data || []
    });
  }

  load() {
    this.loading = true;
    this.api.getPrescriptions({ search: this.search, limit: 20 }).subscribe({
      next: res => { this.prescriptions = res.data; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load prescriptions'); }
    });
  }

  addRow() {
    this.rxItems.push({ medicine_id: null, dose: '', frequency: '', duration: '', quantity: 1 });
  }

  removeRow(i: number) {
    this.rxItems.splice(i, 1);
  }

  clearForm() {
    this.appointmentId = null;
    this.router.navigate(['/prescriptions']);
  }

  saveRx() {
    if (!this.appointmentId) return;
    const valid = this.rxItems.every(i => i.medicine_id && i.dose && i.frequency && i.duration);
    if (!valid) {
      this.toast.error('Please fill all medicine fields.');
      return;
    }

    this.saving = true;
    this.api.createPrescription({
      appointment_id: this.appointmentId,
      notes: this.notes,
      items: this.rxItems
    }).subscribe({
      next: () => {
        this.saving = false;
        this.toast.success('Prescription saved!');
        this.appointmentId = null;
        this.notes = '';
        this.rxItems = [{ medicine_id: null, dose: '', frequency: '', duration: '', quantity: 1 }];
        this.router.navigate(['/prescriptions']);
        this.load();
      },
      error: err => {
        this.saving = false;
        this.toast.error(err.error?.message || 'Could not save prescription');
      }
    });
  }

  printRx(rxId: number) {
    this.printingRxId = rxId;
    setTimeout(() => {
      window.print();
      this.printingRxId = null;
    }, 50);
  }

  orderMedicines(rx: any) {
    const items = rx.items.map((it: any) => ({
      medicine_id: it.medicine_id,
      name: it.medicine_name,
      price: Number(it.price),
      qty: it.quantity || 1,
      stock: it.stock
    }));
    sessionStorage.setItem('medicare_cart', JSON.stringify({ prescription_id: rx.id, items }));
    this.router.navigate(['/pharmacy']);
  }
}

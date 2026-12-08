import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-doctors',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Find Doctors</h2>
        <p class="muted">Search by name, specialization, or symptom (e.g. fever, heart, skin)</p>
      </div>
    </div>

    <div class="card search-panel">
      <div class="search-row">
        <input class="form-control" [(ngModel)]="search" (keyup.enter)="applyFilters()" placeholder="Search by doctor name, specialization or symptom...">
        <select class="form-control filter-sel" [(ngModel)]="sort" (change)="applyFilters()">
          <option value="rating">Sort: Highest Rated</option>
          <option value="fee_asc">Sort: Fee Low → High</option>
          <option value="fee_desc">Sort: Fee High → Low</option>
          <option value="experience">Sort: Most Experienced</option>
        </select>
        <select class="form-control filter-sel" [(ngModel)]="availability" (change)="applyFilters()">
          <option value="">Any Availability</option>
          <option value="today">Available Today</option>
          <option value="tomorrow">Available Today/Tomorrow</option>
        </select>
        <button class="btn btn-primary" (click)="applyFilters()">Search</button>
      </div>

      <div class="chips">
        <button *ngFor="let s of specializations"
                class="chip"
                [class.active]="selectedSpec === s"
                (click)="selectSpec(s)">
          {{ s }}
        </button>
      </div>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <div *ngIf="!loading && doctors.length === 0" class="card empty-state">
      No doctors found matching your criteria. Try clearing filters.
    </div>

    <div class="grid-3" *ngIf="!loading && doctors.length > 0">
      <div class="card doc-card" *ngFor="let d of doctors">
        <div class="doc-top">
          <div class="doc-avatar">{{ d.name[4] || d.name[0] }}</div>
          <div>
            <div class="doc-name">{{ d.name }}</div>
            <div class="doc-spec">{{ d.specialization }}</div>
            <div class="doc-meta">{{ d.experience_years }} yrs exp • ★ {{ d.rating }}</div>
          </div>
        </div>
        <div class="doc-mid">
          <div>Consultation: <strong>₹{{ d.consultation_fee }}</strong></div>
          <div class="next-slot" *ngIf="d.nextSlot">Next slot: {{ d.nextSlot.label }}</div>
          <div class="muted" *ngIf="!d.nextSlot">No slots in next 7 days</div>
        </div>
        <div class="doc-actions">
          <a [routerLink]="['/book', d.id]" class="btn btn-primary btn-sm">Book Now</a>
          <button class="btn btn-outline btn-sm" (click)="openProfile(d.id)">View Profile</button>
        </div>
      </div>
    </div>

    <div class="pagination" *ngIf="totalPages > 1">
      <button class="btn btn-outline btn-sm" [disabled]="page <= 1" (click)="changePage(page - 1)">← Prev</button>
      <span>Page {{ page }} of {{ totalPages }}</span>
      <button class="btn btn-outline btn-sm" [disabled]="page >= totalPages" (click)="changePage(page + 1)">Next →</button>
    </div>

    <!-- Doctor Profile Modal -->
    <div class="modal-backdrop" *ngIf="profileData" (click)="profileData = null">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div style="display:flex; justify-content:space-between; align-items:start;">
          <div>
            <h3 style="margin:0;">{{ profileData.doctor.name }}</h3>
            <div class="doc-spec">{{ profileData.doctor.specialization }} • {{ profileData.doctor.qualifications }}</div>
          </div>
          <button class="btn btn-outline btn-sm" (click)="profileData = null">✕</button>
        </div>
        <p style="margin: 1rem 0;">{{ profileData.doctor.bio }}</p>
        <div class="profile-stats">
          <span>Experience: <strong>{{ profileData.doctor.experience_years }} yrs</strong></span>
          <span>Fee: <strong>₹{{ profileData.doctor.consultation_fee }}</strong></span>
          <span>Rating: <strong>★ {{ profileData.doctor.rating }}</strong></span>
        </div>

        <h4 style="margin-top: 1.25rem; margin-bottom: 0.5rem;">Patient Reviews</h4>
        <div *ngIf="profileData.reviews.length === 0" class="muted">No reviews yet.</div>
        <div *ngFor="let r of profileData.reviews" class="review-item">
          <div><strong>{{ r.patient_name }}</strong> • ★ {{ r.rating }}/5</div>
          <div class="muted">{{ r.comment }}</div>
        </div>

        <div style="margin-top: 1.25rem; text-align: right;">
          <a [routerLink]="['/book', profileData.doctor.id]" class="btn btn-primary">Book Appointment →</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { margin-bottom: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.85rem; margin: 0; }
    .search-panel { margin-bottom: 1.25rem; }
    .search-row { display: flex; gap: 0.65rem; flex-wrap: wrap; }
    .search-row input { flex: 2; min-width: 220px; }
    .filter-sel { flex: 1; min-width: 150px; }
    .chips { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.85rem; }
    .chip { padding: 0.35rem 0.85rem; border-radius: 999px; border: 1px solid var(--border); background: #fff; font-size: 0.82rem; font-weight: 500; cursor: pointer; }
    .chip.active { background: var(--primary); color: #fff; border-color: var(--primary); }
    .doc-card { display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem; }
    .doc-top { display: flex; gap: 0.85rem; align-items: center; }
    .doc-avatar { width: 46px; height: 46px; border-radius: 50%; background: var(--primary); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; flex-shrink: 0; }
    .doc-name { font-weight: 700; font-size: 1rem; }
    .doc-spec { color: var(--primary); font-weight: 600; font-size: 0.84rem; }
    .doc-meta { font-size: 0.8rem; color: var(--text-muted); }
    .doc-mid { font-size: 0.84rem; border-top: 1px solid var(--border); padding-top: 0.65rem; }
    .next-slot { color: var(--success); font-weight: 600; font-size: 0.8rem; margin-top: 0.2rem; }
    .doc-actions { display: flex; gap: 0.5rem; }
    .doc-actions > * { flex: 1; }
    .pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1.25rem; }
    .profile-stats { display: flex; gap: 1.25rem; background: #f8fafc; padding: 0.75rem; border-radius: 8px; font-size: 0.875rem; }
    .review-item { border-bottom: 1px solid var(--border); padding: 0.5rem 0; font-size: 0.85rem; }
  `]
})
export class DoctorsComponent implements OnInit {
  loading = true;
  doctors: any[] = [];
  search = '';
  selectedSpec = 'All';
  sort = 'rating';
  availability = '';
  page = 1;
  totalPages = 1;
  profileData: any = null;

  specializations = ['All', 'Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic', 'General Physician', 'Neurologist'];

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.loadDoctors();
  }

  loadDoctors() {
    this.loading = true;
    this.api.getDoctors({
      search: this.search,
      specialization: this.selectedSpec === 'All' ? '' : this.selectedSpec,
      sort: this.sort,
      availability: this.availability,
      page: this.page,
      limit: 10
    }).subscribe({
      next: res => {
        this.doctors = res.data;
        this.totalPages = res.pagination.totalPages || 1;
        this.loading = false;
      },
      error: () => { this.loading = false; this.toast.error('Failed to load doctors'); }
    });
  }

  selectSpec(s: string) {
    this.selectedSpec = s;
    this.page = 1;
    this.loadDoctors();
  }

  applyFilters() {
    this.page = 1;
    this.loadDoctors();
  }

  changePage(p: number) {
    this.page = p;
    this.loadDoctors();
  }

  openProfile(id: number) {
    this.api.getDoctorById(id).subscribe({
      next: res => this.profileData = res,
      error: () => this.toast.error('Could not load doctor profile')
    });
  }
}

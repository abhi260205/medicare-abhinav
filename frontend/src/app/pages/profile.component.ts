import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 style="margin-top:0;">Profile &amp; Settings</h2>
    <div *ngIf="loading" class="spinner"></div>

    <div class="grid-2" *ngIf="!loading && user">
      <div class="card">
        <h3>Personal Details</h3>
        <div class="form-group"><label>Name</label><input class="form-control" [(ngModel)]="form.name"></div>
        <div class="form-group"><label>Email</label><input class="form-control" [value]="user.email" disabled></div>
        <div class="form-group"><label>Phone (10 digits)</label><input class="form-control" [(ngModel)]="form.phone"></div>

        <ng-container *ngIf="user.role === 'PATIENT'">
          <div class="grid-2">
            <div class="form-group"><label>Age</label><input class="form-control" type="number" [(ngModel)]="form.age"></div>
            <div class="form-group">
              <label>Blood Group</label>
              <input class="form-control" [(ngModel)]="form.blood_group">
            </div>
          </div>
          <div class="form-group"><label>Address</label><input class="form-control" [(ngModel)]="form.address"></div>
          <div class="form-group"><label>Allergies</label><input class="form-control" [(ngModel)]="form.allergies"></div>
        </ng-container>

        <ng-container *ngIf="user.role === 'DOCTOR'">
          <div class="grid-2">
            <div class="form-group"><label>Specialization</label><input class="form-control" [(ngModel)]="form.specialization"></div>
            <div class="form-group"><label>Consultation Fee (₹)</label><input class="form-control" type="number" min="0" [(ngModel)]="form.consultation_fee"></div>
          </div>
          <div class="form-group"><label>Bio</label><textarea class="form-control" rows="2" [(ngModel)]="form.bio"></textarea></div>
        </ng-container>

        <button class="btn btn-primary" (click)="saveProfile()">Save Changes</button>
      </div>

      <div class="card">
        <h3>Change Password</h3>
        <div class="form-group"><label>Current Password</label><input class="form-control" type="password" [(ngModel)]="pw.currentPassword"></div>
        <div class="form-group"><label>New Password (min 6 chars)</label><input class="form-control" type="password" [(ngModel)]="pw.newPassword"></div>
        <button class="btn btn-outline" (click)="changePassword()">Update Password</button>
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  loading = true;
  user: any = null;
  form: any = {};
  pw = { currentPassword: '', newPassword: '' };

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.api.getMe().subscribe({
      next: res => {
        this.user = res.user;
        this.form = { ...res.user, ...(res.profile || {}) };
        this.loading = false;
      },
      error: () => { this.loading = false; this.toast.error('Failed to load profile'); }
    });
  }

  saveProfile() {
    this.api.updateProfile(this.form).subscribe({
      next: () => this.toast.success('Profile updated!'),
      error: err => this.toast.error(err.error?.message || 'Update failed')
    });
  }

  changePassword() {
    this.api.changePassword(this.pw).subscribe({
      next: () => {
        this.toast.success('Password updated!');
        this.pw = { currentPassword: '', newPassword: '' };
      },
      error: err => this.toast.error(err.error?.message || 'Password update failed')
    });
  }
}

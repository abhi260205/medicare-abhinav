import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-left">
          <div class="brand-title">+ MediCare</div>
          <h2>Your health,<br>organised.</h2>
          <p class="subtitle">Appointments, prescriptions &amp; medicines in one place.</p>

          <div class="role-cards">
            <div *ngFor="let r of roles"
                 class="role-card"
                 [class.selected]="selectedRole === r.role"
                 (click)="selectDemoRole(r)">
              <span class="role-icon">{{ r.icon }}</span>
              <div>
                <div class="role-label">{{ r.label }}</div>
                <div class="role-hint">{{ r.email }}</div>
              </div>
              <span class="arrow">›</span>
            </div>
          </div>
        </div>

        <div class="auth-right">
          <h2>{{ isRegister ? 'Create Patient Account' : 'Welcome back' }}</h2>
          <p class="muted">{{ isRegister ? 'Register to book doctors and order medicines' : 'Sign in to continue to MediCare' }}</p>

          <form (ngSubmit)="submit()" #f="ngForm">
            <div class="form-group" *ngIf="isRegister">
              <label>Full Name *</label>
              <input class="form-control" name="name" [(ngModel)]="form.name" required placeholder="Priya Patel">
            </div>

            <div class="form-group">
              <label>Email address *</label>
              <input class="form-control" type="email" name="email" [(ngModel)]="form.email" required placeholder="you@example.com">
            </div>

            <div class="form-group">
              <label>Password * <span class="muted">(min 6 chars)</span></label>
              <input class="form-control" type="password" name="password" [(ngModel)]="form.password" required minlength="6" placeholder="••••••">
            </div>

            <div class="form-group" *ngIf="isRegister">
              <label>Phone (10 digits) *</label>
              <input class="form-control" name="phone" [(ngModel)]="form.phone" required pattern="^[0-9]{10}$" placeholder="9811111111">
            </div>

            <div *ngIf="errorMsg" class="error-banner">{{ errorMsg }}</div>

            <button class="btn btn-primary submit-btn" type="submit" [disabled]="loading">
              {{ loading ? 'Please wait...' : (isRegister ? 'Create Account →' : 'Sign In →') }}
            </button>
          </form>

          <div class="toggle-link">
            <span *ngIf="!isRegister">Don't have an account? <a href="javascript:void(0)" (click)="toggleMode()">Register</a></span>
            <span *ngIf="isRegister">Already have an account? <a href="javascript:void(0)" (click)="toggleMode()">Sign In</a></span>
          </div>

          <div class="demo-box">
            <strong>Demo accounts (click a role on the left to auto-fill):</strong><br>
            Admin: <code>admin&#64;medicare.in</code> / <code>admin123</code><br>
            Doctor: <code>dr.rao&#64;medicare.in</code> / <code>doctor123</code><br>
            Patient: <code>priya&#64;medicare.in</code> / <code>patient123</code><br>
            Pharmacist: <code>pharma&#64;medicare.in</code> / <code>pharma123</code>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; background: #eef4f4; }
    .auth-card { display: grid; grid-template-columns: 1fr 1.15fr; max-width: 920px; width: 100%; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.1); }
    .auth-left { background: var(--primary); color: #fff; padding: 2.25rem; display: flex; flex-direction: column; }
    .brand-title { font-size: 1.35rem; font-weight: 700; margin-bottom: 1.5rem; }
    .auth-left h2 { margin: 0 0 0.5rem; font-size: 1.75rem; line-height: 1.2; }
    .subtitle { color: #ccfbf1; font-size: 0.9rem; margin-bottom: 1.5rem; }
    .role-cards { display: flex; flex-direction: column; gap: 0.65rem; }
    .role-card {
      background: rgba(255,255,255,0.95); color: var(--text);
      border-radius: 10px; padding: 0.7rem 0.9rem;
      display: flex; align-items: center; gap: 0.75rem; cursor: pointer;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .role-card:hover { transform: translateX(3px); }
    .role-card.selected { box-shadow: 0 0 0 3px #99f6e4; }
    .role-icon { font-size: 1.25rem; }
    .role-label { font-weight: 600; font-size: 0.9rem; }
    .role-hint { font-size: 0.75rem; color: var(--text-muted); }
    .arrow { margin-left: auto; font-size: 1.25rem; color: var(--text-muted); }

    .auth-right { padding: 2.25rem; }
    .auth-right h2 { margin: 0 0 0.25rem; }
    .muted { color: var(--text-muted); font-size: 0.875rem; margin-top: 0; }
    .submit-btn { width: 100%; padding: 0.7rem; font-size: 0.95rem; margin-top: 0.5rem; }
    .error-banner { background: var(--danger-bg); color: var(--danger); padding: 0.6rem 0.85rem; border-radius: 8px; font-size: 0.85rem; margin-bottom: 0.75rem; }
    .toggle-link { text-align: center; margin-top: 1rem; font-size: 0.875rem; }
    .demo-box { margin-top: 1.25rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 0.75rem; font-size: 0.78rem; color: #166534; line-height: 1.6; }

    @media (max-width: 760px) {
      .auth-card { grid-template-columns: 1fr; }
      .auth-left { padding: 1.5rem; }
    }
  `]
})
export class LoginComponent implements OnInit {
  isRegister = false;
  loading = false;
  errorMsg = '';
  selectedRole = 'PATIENT';

  form = { name: '', email: '', password: '', phone: '' };

  roles = [
    { role: 'PATIENT', label: 'Patient', icon: '🧑', email: 'priya@medicare.in', pass: 'patient123' },
    { role: 'DOCTOR', label: 'Doctor', icon: '🩺', email: 'dr.rao@medicare.in', pass: 'doctor123' },
    { role: 'ADMIN', label: 'Admin', icon: '📊', email: 'admin@medicare.in', pass: 'admin123' },
    { role: 'PHARMACIST', label: 'Pharmacist', icon: '💊', email: 'pharma@medicare.in', pass: 'pharma123' }
  ];

  constructor(private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    if (this.auth.isLoggedIn) {
      this.auth.redirectByRole();
    }
  }

  selectDemoRole(r: any) {
    this.selectedRole = r.role;
    this.isRegister = false;
    this.form.email = r.email;
    this.form.password = r.pass;
    this.errorMsg = '';
  }

  toggleMode() {
    this.isRegister = !this.isRegister;
    this.errorMsg = '';
  }

  submit() {
    this.errorMsg = '';
    if (!this.form.email || !this.form.password) {
      this.errorMsg = 'Please enter email and password.';
      return;
    }
    this.loading = true;
    const req$ = this.isRegister
      ? this.auth.register(this.form)
      : this.auth.login(this.form.email, this.form.password);

    req$.subscribe({
      next: () => {
        this.loading = false;
        this.toast.success(this.isRegister ? 'Account created!' : 'Signed in successfully');
        this.auth.redirectByRole();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.message || 'Authentication failed.';
      }
    });
  }
}

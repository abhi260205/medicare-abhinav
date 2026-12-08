import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { AuthService, AuthUser } from '../core/auth.service';
import { ToastService, Toast } from '../core/toast.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: string[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  template: `
    <div class="shell">
      <aside class="sidebar no-print" [class.open]="mobileOpen">
        <div class="brand">
          <span class="brand-plus">+</span> MediCare
        </div>
        <nav class="nav-list">
          <a *ngFor="let item of visibleNav"
             [routerLink]="item.route"
             routerLinkActive="active"
             (click)="mobileOpen = false"
             class="nav-item">
            <span class="nav-icon">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </a>
        </nav>
        <div class="sidebar-footer">
          <div class="user-chip" *ngIf="user">
            <div class="avatar">{{ user.name[0] }}</div>
            <div class="user-meta">
              <div class="user-name">{{ user.name }}</div>
              <div class="user-role">{{ user.role }}</div>
            </div>
          </div>
          <button class="btn btn-outline btn-sm logout-btn" (click)="logout()">Sign Out</button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar no-print">
          <button class="menu-btn" (click)="mobileOpen = !mobileOpen">☰</button>
          <div class="topbar-title">Smart Hospital &amp; Pharmacy</div>
          <div class="topbar-right" *ngIf="user">
            <span class="badge badge-info">{{ user.role }}</span>
            <span class="topbar-user">{{ user.name }}</span>
          </div>
        </header>

        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>

      <!-- Toast notifications -->
      <div class="toast-container no-print">
        <div *ngFor="let t of toasts" class="toast" [class]="'toast-' + t.type" (click)="toastService.dismiss(t.id)">
          {{ t.message }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 240px;
      background: var(--sidebar-bg);
      color: #e2e8f0;
      display: flex;
      flex-direction: column;
      padding: 1.25rem 0.9rem;
      position: sticky;
      top: 0;
      height: 100vh;
      z-index: 50;
    }
    .brand {
      font-size: 1.25rem;
      font-weight: 700;
      color: #fff;
      padding: 0 0.5rem 1.25rem;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .brand-plus {
      background: var(--primary);
      color: #fff;
      width: 26px;
      height: 26px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
    }
    .nav-list { flex: 1; display: flex; flex-direction: column; gap: 0.25rem; margin-top: 1rem; overflow-y: auto; }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      color: #cbd5e1;
      font-size: 0.9rem;
      font-weight: 500;
      text-decoration: none;
    }
    .nav-item:hover { background: rgba(255,255,255,0.08); color: #fff; text-decoration: none; }
    .nav-item.active { background: var(--primary); color: #fff; font-weight: 600; }
    .sidebar-footer { padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1); }
    .user-chip { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.75rem; }
    .avatar {
      width: 34px; height: 34px; border-radius: 50%;
      background: var(--primary); color: #fff;
      display: flex; align-items: center; justify-content: center; font-weight: 700;
    }
    .user-name { font-size: 0.85rem; font-weight: 600; color: #fff; }
    .user-role { font-size: 0.72rem; color: #94a3b8; }
    .logout-btn { width: 100%; background: transparent; color: #cbd5e1; border-color: rgba(255,255,255,0.2); }
    .logout-btn:hover { background: rgba(255,255,255,0.1); color: #fff; }

    .main-area { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      background: #fff;
      border-bottom: 1px solid var(--border);
      padding: 0.75rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .menu-btn { display: none; background: none; border: 1px solid var(--border); border-radius: 6px; padding: 0.3rem 0.6rem; font-size: 1.1rem; cursor: pointer; }
    .topbar-title { font-weight: 600; color: var(--text-muted); font-size: 0.9rem; }
    .topbar-right { display: flex; align-items: center; gap: 0.65rem; }
    .topbar-user { font-weight: 600; font-size: 0.9rem; }
    .content { padding: 1.5rem; max-width: 1280px; width: 100%; margin: 0 auto; }

    .toast-container { position: fixed; bottom: 1.25rem; right: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; z-index: 2000; }
    .toast { padding: 0.75rem 1.1rem; border-radius: 8px; color: #fff; font-size: 0.875rem; font-weight: 500; box-shadow: 0 4px 12px rgba(0,0,0,0.15); cursor: pointer; max-width: 340px; }
    .toast-success { background: var(--success); }
    .toast-error { background: var(--danger); }
    .toast-info { background: var(--primary); }

    @media (max-width: 820px) {
      .sidebar { position: fixed; left: -260px; transition: left 0.2s ease; }
      .sidebar.open { left: 0; }
      .menu-btn { display: inline-block; }
      .content { padding: 1rem; }
    }
  `]
})
export class ShellComponent implements OnInit {
  user: AuthUser | null = null;
  toasts: Toast[] = [];
  mobileOpen = false;

  private allNav: NavItem[] = [
    { label: 'Dashboard', route: '/patient', icon: '🏠', roles: ['PATIENT'] },
    { label: 'Dashboard', route: '/doctor', icon: '🩺', roles: ['DOCTOR'] },
    { label: 'Admin Overview', route: '/admin', icon: '📊', roles: ['ADMIN'] },
    { label: 'Find Doctors', route: '/doctors', icon: '🔍', roles: ['PATIENT', 'ADMIN'] },
    { label: 'Appointments', route: '/appointments', icon: '📅', roles: ['PATIENT', 'DOCTOR', 'ADMIN'] },
    { label: 'Prescriptions', route: '/prescriptions', icon: '📋', roles: ['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'] },
    { label: 'Pharmacy & Stock', route: '/pharmacy', icon: '💊', roles: ['PATIENT', 'PHARMACIST', 'ADMIN'] },
    { label: 'Lab Tests', route: '/lab-tests', icon: '🧪', roles: ['PATIENT', 'DOCTOR', 'ADMIN'] },
    { label: 'Profile & Settings', route: '/profile', icon: '⚙️', roles: ['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'] }
  ];

  visibleNav: NavItem[] = [];

  constructor(private auth: AuthService, public toastService: ToastService) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => {
      this.user = u;
      this.visibleNav = u ? this.allNav.filter(n => n.roles.includes(u.role)) : [];
    });
    this.toastService.toasts$.subscribe(t => this.toasts = t);
  }

  logout() {
    this.auth.logout();
  }
}

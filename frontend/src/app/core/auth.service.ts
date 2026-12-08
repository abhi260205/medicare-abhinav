import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, tap } from 'rxjs';
import { API_BASE_URL } from './api.config';

export type UserRole = 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'PHARMACIST';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'medicare_token';
  private readonly USER_KEY = 'medicare_user';

  private userSubject = new BehaviorSubject<AuthUser | null>(this.loadStoredUser());
  user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  get token(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  get isLoggedIn(): boolean {
    return !!this.token && !!this.currentUser;
  }

  login(email: string, password: string) {
    return this.http.post<{ token: string; user: AuthUser }>(`${API_BASE_URL}/auth/login`, { email, password }).pipe(
      tap(res => this.setSession(res.token, res.user))
    );
  }

  register(payload: any) {
    return this.http.post<{ token: string; user: AuthUser }>(`${API_BASE_URL}/auth/register`, payload).pipe(
      tap(res => this.setSession(res.token, res.user))
    );
  }

  private setSession(token: string, user: AuthUser) {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.userSubject.next(null);
    this.router.navigate(['/login']);
  }

  redirectByRole() {
    const role = this.currentUser?.role;
    if (role === 'ADMIN') this.router.navigate(['/admin']);
    else if (role === 'DOCTOR') this.router.navigate(['/doctor']);
    else if (role === 'PHARMACIST') this.router.navigate(['/pharmacy']);
    else this.router.navigate(['/patient']);
  }
}

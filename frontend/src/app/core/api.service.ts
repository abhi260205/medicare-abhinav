import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  private toParams(obj: Record<string, any>): HttpParams {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    }
    return params;
  }

  // Profile
  getMe() { return this.http.get<any>(`${API_BASE_URL}/auth/me`); }
  updateProfile(data: any) { return this.http.put<any>(`${API_BASE_URL}/auth/profile`, data); }
  changePassword(data: any) { return this.http.put<any>(`${API_BASE_URL}/auth/change-password`, data); }

  // Doctors
  getDoctors(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/doctors`, { params: this.toParams(query) });
  }
  getDoctorById(id: number) { return this.http.get<any>(`${API_BASE_URL}/doctors/${id}`); }
  getDoctorSlots(id: number, date: string) {
    return this.http.get<any>(`${API_BASE_URL}/doctors/${id}/slots`, { params: this.toParams({ date }) });
  }
  addDoctorReview(id: number, data: { rating: number; comment: string }) {
    return this.http.post<any>(`${API_BASE_URL}/doctors/${id}/reviews`, data);
  }

  // Appointments
  bookAppointment(data: any) { return this.http.post<any>(`${API_BASE_URL}/appointments`, data); }
  getAppointments(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/appointments`, { params: this.toParams(query) });
  }
  updateAppointmentStatus(id: number, status: string) {
    return this.http.patch<any>(`${API_BASE_URL}/appointments/${id}/status`, { status });
  }
  rescheduleAppointment(id: number, data: { appointment_date: string; slot_time: string }) {
    return this.http.patch<any>(`${API_BASE_URL}/appointments/${id}/reschedule`, data);
  }

  // Prescriptions
  createPrescription(data: any) { return this.http.post<any>(`${API_BASE_URL}/prescriptions`, data); }
  getPrescriptions(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/prescriptions`, { params: this.toParams(query) });
  }
  getPrescriptionById(id: number) { return this.http.get<any>(`${API_BASE_URL}/prescriptions/${id}`); }

  // Pharmacy
  getMedicines(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/medicines`, { params: this.toParams(query) });
  }
  createMedicine(data: any) { return this.http.post<any>(`${API_BASE_URL}/medicines`, data); }
  updateMedicine(id: number, data: any) { return this.http.put<any>(`${API_BASE_URL}/medicines/${id}`, data); }
  deleteMedicine(id: number) { return this.http.delete<any>(`${API_BASE_URL}/medicines/${id}`); }
  createOrder(data: any) { return this.http.post<any>(`${API_BASE_URL}/orders`, data); }
  getOrders(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/orders`, { params: this.toParams(query) });
  }
  updateOrderStatus(id: number, status: string) {
    return this.http.patch<any>(`${API_BASE_URL}/orders/${id}/status`, { status });
  }

  // Lab Tests
  getLabTests(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/lab-tests`, { params: this.toParams(query) });
  }
  bookLabTest(data: any) { return this.http.post<any>(`${API_BASE_URL}/lab-bookings`, data); }
  getLabBookings(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/lab-bookings`, { params: this.toParams(query) });
  }
  updateLabBookingStatus(id: number, status: string) {
    return this.http.patch<any>(`${API_BASE_URL}/lab-bookings/${id}/status`, { status });
  }
  getLabReport(id: number) { return this.http.get<any>(`${API_BASE_URL}/lab-bookings/${id}/report`); }

  // Dashboards & Admin
  getPatientDashboard() { return this.http.get<any>(`${API_BASE_URL}/dashboard/patient`); }
  getDoctorDashboard() { return this.http.get<any>(`${API_BASE_URL}/dashboard/doctor`); }
  getAdminDashboard() { return this.http.get<any>(`${API_BASE_URL}/dashboard/admin`); }
  getAdminUsers(query: Record<string, any> = {}) {
    return this.http.get<any>(`${API_BASE_URL}/admin/users`, { params: this.toParams(query) });
  }
  createStaff(data: any) { return this.http.post<any>(`${API_BASE_URL}/admin/staff`, data); }
  toggleUserActive(id: number) { return this.http.patch<any>(`${API_BASE_URL}/admin/users/${id}/toggle`, {}); }
}

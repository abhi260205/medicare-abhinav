import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login.component';
import { PatientDashboardComponent } from './pages/patient-dashboard.component';
import { DoctorDashboardComponent } from './pages/doctor-dashboard.component';
import { AdminDashboardComponent } from './pages/admin-dashboard.component';
import { DoctorsComponent } from './pages/doctors.component';
import { BookAppointmentComponent } from './pages/book-appointment.component';
import { AppointmentsComponent } from './pages/appointments.component';
import { PrescriptionsComponent } from './pages/prescriptions.component';
import { PharmacyComponent } from './pages/pharmacy.component';
import { LabTestsComponent } from './pages/lab-tests.component';
import { ProfileComponent } from './pages/profile.component';
import { NotFoundComponent } from './pages/not-found.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'patient', pathMatch: 'full' },
      { path: 'patient', component: PatientDashboardComponent, canActivate: [authGuard], data: { roles: ['PATIENT'] } },
      { path: 'doctor', component: DoctorDashboardComponent, canActivate: [authGuard], data: { roles: ['DOCTOR'] } },
      { path: 'admin', component: AdminDashboardComponent, canActivate: [authGuard], data: { roles: ['ADMIN'] } },
      { path: 'doctors', component: DoctorsComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'ADMIN'] } },
      { path: 'book/:doctorId', component: BookAppointmentComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'ADMIN'] } },
      { path: 'appointments', component: AppointmentsComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'DOCTOR', 'ADMIN'] } },
      { path: 'prescriptions', component: PrescriptionsComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'] } },
      { path: 'pharmacy', component: PharmacyComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'PHARMACIST', 'ADMIN'] } },
      { path: 'lab-tests', component: LabTestsComponent, canActivate: [authGuard], data: { roles: ['PATIENT', 'DOCTOR', 'ADMIN'] } },
      { path: 'profile', component: ProfileComponent, canActivate: [authGuard] }
    ]
  },
  { path: '**', component: NotFoundComponent }
];

# MediCare — Smart Hospital & Pharmacy Management System

A full-stack hospital & pharmacy management web application built with **Angular 19 + Node.js (Express) + MySQL 8/9**.

## Tech Stack
- **Frontend:** Angular 19 (Standalone Components, Reactive/Template Forms, HttpClient with JWT Interceptor, Role Guards)
- **Backend:** Node.js + Express (`mysql2/promise`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`)
- **Database:** MySQL 8+ / 9+ (Normalized schema with FKs, indexes, check constraints, and DB-level double-booking prevention)

## Folder Structure
```
medicare/
├── README.md
├── .gitignore
├── frontend/                 # Angular 19 app (http://localhost:4200)
│   └── src/app/
│       ├── core/             # AuthService, ApiService, Guards, JWT Interceptor, Toast
│       ├── layout/           # Role-aware Sidebar Shell
│       └── pages/            # Dashboards, Doctors, Booking, Appointments, Rx, Pharmacy, Labs, Profile
├── backend/                  # Express REST API (http://localhost:5001)
│   ├── .env.example
│   └── src/
│       ├── config/db.js
│       ├── middleware/       # JWT auth, RBAC authorize, global errorHandler
│       ├── utils/            # Slot generation & date/time helpers
│       ├── controllers/
│       ├── routes/
│       └── app.js
├── database/
│   ├── schema.sql            # DDL only
│   ├── seed.sql              # Demo & sample data
│   └── medicare_dump.sql     # Full schema + data dump
└── docs/
    └── API_DOCS.md           # REST endpoint reference
```

## 10-Minute Setup

### 1. Restore MySQL Database
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS medicare;"
mysql -u root -p medicare < database/medicare_dump.sql
```
*(Alternatively, run `database/schema.sql` followed by `database/seed.sql`.)*

### 2. Start Backend API (Port `5001`)
```bash
cd backend
cp .env.example .env   # update DB_PASSWORD if your MySQL root has a password
npm install
npm run dev
```

### 3. Start Angular Frontend (Port `4200`)
```bash
cd frontend
npm install
npm start
```
Open **http://localhost:4200** in your browser.

## Demo Login Accounts
| Role | Email | Password | What to Test |
|------|-------|----------|--------------|
| **Admin** | `admin@medicare.in` | `admin123` | Live KPIs, 7-day chart, department stats, CSV export, doctor/patient management |
| **Doctor** | `dr.rao@medicare.in` | `doctor123` | Today's queue in slot order, mark Complete/No-show, write digital prescriptions |
| **Patient** | `priya@medicare.in` | `patient123` | Search doctors, book live slots, view/print Rx, order medicines, book lab tests |
| **Pharmacist** | `pharma@medicare.in` | `pharma123` | Medicine stock CRUD, low-stock (`<10`) & expired alerts, order fulfilment |

> **Note:** Public registration creates **Patient** accounts only. **Doctor** and **Pharmacist** accounts are created by an Admin (`Admin Overview → Doctors & Patients → + Add Doctor / Pharmacist`) or via seed data.

## Business Rules & Edge Cases Handled
- **No Double-Booking (R1, R2, R3):** Enforced both in `appointmentController.js` and at the MySQL level via a `UNIQUE` index on generated column `active_slot_key` (ignoring `CANCELLED` rows). Past dates/times, weekly off days, and overlapping patient bookings are rejected with `400` / `409`.
- **Pharmacy Stock & Expiry (R4, R8):** Checkout runs inside a MySQL transaction with `SELECT ... FOR UPDATE` row locking. Out-of-stock, insufficient stock (`"Only X left in stock"`), and expired medicines (`expiry_date < CURDATE()`) are rejected with `400`.
- **Strict RBAC & Scoping (R5, R6):** Every protected route validates the JWT and role (`401`/`403`), and queries are scoped by `req.user.id` so patients only see their own data and doctors only see their own queue/patients.
- **Soft Deletes & Deactivation (R9):** Deleting a medicine sets `is_active = FALSE` to preserve prescription/order history; deactivating a doctor sets `is_available = FALSE` so they disappear from search and cannot be booked.


## Screenshots of the web app

Note to open: hold Alt key and click

![alt text](image.png)

![alt text](<Screenshot 2026-12-09 at 5.55.36 PM.png>)

![alt text](<Screenshot 2026-12-09 at 5.55.36 PM-1.png>)

![alt text](<Screenshot 2026-12-09 at 5.56.59 PM.png>)

![alt text](<Screenshot 2026-12-09 at 5.57.47 PM.png>)

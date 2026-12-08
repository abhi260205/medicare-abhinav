# MediCare REST API Reference

Base URL: `http://localhost:5001/api`  
Protected routes require `Authorization: Bearer <token>`.

## Auth & Profile
- `POST /auth/register` — Register patient (`name, email, password, phone`)
- `POST /auth/login` — Login (`email, password`) -> returns `{ token, user }`
- `GET /auth/me` — Current user & role profile
- `PUT /auth/profile` — Update user & role profile
- `PUT /auth/change-password` — Update password

## Doctors
- `GET /doctors` — Search (`search`), filter (`specialization, minExp, minRating, maxFee, availability`), sort (`rating, fee_asc, fee_desc, experience`), paginate (`page, limit`)
- `GET /doctors/:id` — Doctor profile, next slot & reviews
- `GET /doctors/:id/slots?date=YYYY-MM-DD` — Live slot availability
- `POST /doctors/:id/reviews` — Patient review (`PATIENT`, requires completed visit)

## Appointments
- `POST /appointments` — Book appointment (`PATIENT, ADMIN`)
- `GET /appointments` — Role-scoped list (`filter=all|upcoming|past|today`, `search`, `status`, `page`, `limit`)
- `PATCH /appointments/:id/status` — Cancel (`PATIENT`), Complete/No-show (`DOCTOR`), or `ADMIN`
- `PATCH /appointments/:id/reschedule` — Reschedule `CONFIRMED` appointment (`PATIENT, ADMIN`)

## Prescriptions
- `POST /prescriptions` — Create Rx linked to appointment (`DOCTOR, ADMIN`)
- `GET /prescriptions` — Role-scoped list with items
- `GET /prescriptions/:id` — Single Rx details

## Pharmacy
- `GET /medicines` — List medicines (`search, category, lowStock, inStock, page, limit`)
- `POST /medicines` | `PUT /medicines/:id` | `DELETE /medicines/:id` — (`PHARMACIST, ADMIN`)
- `POST /orders` — Patient checkout with transactional stock decrement (`PATIENT`)
- `GET /orders` — Role-scoped orders
- `PATCH /orders/:id/status` — Fulfil/Cancel order (`PHARMACIST, ADMIN`)

## Lab Tests
- `GET /lab-tests` — Master lab test list
- `POST /lab-bookings` — Book lab test
- `GET /lab-bookings` — Role-scoped bookings
- `PATCH /lab-bookings/:id/status` — Update status (`BOOKED` -> `SAMPLE_COLLECTED` -> `REPORT_READY`)
- `GET /lab-bookings/:id/report` — Download report summary

## Dashboards & Admin
- `GET /dashboard/patient` — Patient KPIs, next appointment, recent visits
- `GET /dashboard/doctor` — Doctor KPIs & today's queue
- `GET /dashboard/admin` — Hospital KPIs, 7-day chart, department breakdown, low-stock alerts
- `GET /admin/users` | `POST /admin/staff` | `PATCH /admin/users/:id/toggle` — User/Doctor management (`ADMIN`)

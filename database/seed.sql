-- MediCare Seed Data (MySQL 8+)
USE medicare;

-- Demo passwords (bcrypt hashed):
-- Admin:      admin123
-- Doctor:     doctor123
-- Patient:    patient123
-- Pharmacist: pharma123

INSERT INTO users (id, name, email, password_hash, phone, role) VALUES
(1,  'Admin User',       'admin@medicare.in',     '$2a$10$h9iiyzCYwLsVHTS6v89VMun8VKlX42itLWOib.jhtvufJNlFprv0i', '9800000001', 'ADMIN'),
(2,  'Dr. Ananya Rao',   'dr.rao@medicare.in',    '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000002', 'DOCTOR'),
(3,  'Dr. Vikram Khan',  'dr.vikram@medicare.in', '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000003', 'DOCTOR'),
(4,  'Dr. Meera Iyer',   'dr.meera@medicare.in',  '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000004', 'DOCTOR'),
(5,  'Dr. Arjun Nair',   'dr.arjun@medicare.in',  '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000005', 'DOCTOR'),
(6,  'Dr. Kavya Shah',   'dr.kavya@medicare.in',  '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000006', 'DOCTOR'),
(7,  'Dr. Rohit Das',    'dr.rohit@medicare.in',  '$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai', '9800000007', 'DOCTOR'),
(8,  'Priya Patel',      'priya@medicare.in',     '$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi', '9811111111', 'PATIENT'),
(9,  'Aarav Sharma',     'aarav@medicare.in',     '$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi', '9811111112', 'PATIENT'),
(10, 'Rohan Mehta',      'rohan@medicare.in',     '$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi', '9811111113', 'PATIENT'),
(11, 'Sneha Reddy',      'sneha@medicare.in',     '$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi', '9811111114', 'PATIENT'),
(12, 'Karthik Verma',    'karthik@medicare.in',   '$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi', '9811111115', 'PATIENT'),
(13, 'Rajesh Kumar',     'pharma@medicare.in',    '$2a$10$XjYSkcfKMIe9HbNOq31u8eqB9f1H3g4noIih4MJAbV6WzjT4Ur9W2', '9822222221', 'PHARMACIST');

INSERT INTO doctors (id, user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings, is_available) VALUES
(1, 2, 'Cardiologist',      'MBBS, MD (Cardiology)',   14, 800.00,  4.9, 'Senior interventional cardiologist specializing in preventive heart care, hypertension, and ECG diagnostics.', '{"start":"09:00","end":"17:00","slot_minutes":30,"off_days":[0]}', TRUE),
(2, 3, 'Dermatologist',     'MBBS, DDVL',               9, 600.00,  4.7, 'Clinical dermatologist treating acne, eczema, allergies, and skin rejuvenation.', '{"start":"10:00","end":"18:00","slot_minutes":30,"off_days":[0]}', TRUE),
(3, 4, 'Pediatrician',      'MBBS, MD (Pediatrics)',   12, 700.00,  4.8, 'Dedicated child specialist for newborn care, vaccinations, and pediatric nutrition.', '{"start":"09:00","end":"16:00","slot_minutes":30,"off_days":[0]}', TRUE),
(4, 5, 'Orthopedic',        'MBBS, MS (Ortho)',        11, 900.00,  4.6, 'Joint replacement and sports injury specialist focusing on knee, spine, and fracture care.', '{"start":"10:00","end":"17:00","slot_minutes":30,"off_days":[0]}', TRUE),
(5, 6, 'General Physician', 'MBBS, DNB (Med)',          7, 500.00,  4.8, 'Primary care physician for fever, infections, diabetes, and routine health checkups.', '{"start":"09:00","end":"18:00","slot_minutes":30,"off_days":[0]}', TRUE),
(6, 7, 'Neurologist',       'MBBS, DM (Neurology)',    15, 1000.00, 4.9, 'Specialist in migraine, epilepsy, stroke recovery, and nerve disorders.', '{"start":"11:00","end":"17:00","slot_minutes":30,"off_days":[0]}', TRUE);

INSERT INTO patients (id, user_id, age, gender, blood_group, address, allergies, emergency_contact) VALUES
(1, 8,  28, 'Female', 'O+',  'Indiranagar, Bengaluru',  'Penicillin', '9811119991'),
(2, 9,  34, 'Male',   'A+',  'Koramangala, Bengaluru',  'None',       '9811119992'),
(3, 10, 42, 'Male',   'B+',  'HSR Layout, Bengaluru',   'Sulfa',      '9811119993'),
(4, 11, 25, 'Female', 'AB+', 'Whitefield, Bengaluru',   'None',       '9811119994'),
(5, 12, 31, 'Male',   'O-',  'Jayanagar, Bengaluru',    'Dust',       '9811119995');

INSERT INTO medicines (id, name, category, description, price, stock, expiry_date) VALUES
(1,  'Paracetamol 650mg',     'Pain & Fever',   'Antipyretic and analgesic tablets (strip of 15)',       32.00,  120, DATE_ADD(CURDATE(), INTERVAL 365 DAY)),
(2,  'Cetirizine 10mg',       'Allergy',        'Non-drowsy antihistamine for cold & allergy',           18.00,    8, DATE_ADD(CURDATE(), INTERVAL 300 DAY)),
(3,  'Azithromycin 250mg',    'Antibiotic',     'Broad-spectrum macrolide antibiotic',                  145.00,    0, DATE_ADD(CURDATE(), INTERVAL 240 DAY)),
(4,  'Vitamin C 500mg',       'Supplements',    'Chewable immunity booster tablets',                     45.00,   85, DATE_ADD(CURDATE(), INTERVAL 400 DAY)),
(5,  'Omeprazole 20mg',       'Gastro',         'Acid reflux and gastritis relief capsules',             55.00,   64, DATE_ADD(CURDATE(), INTERVAL 280 DAY)),
(6,  'Amoxicillin 500mg',     'Antibiotic',     'Bacterial infection treatment capsules',               110.00,   40, DATE_ADD(CURDATE(), INTERVAL 210 DAY)),
(7,  'Metformin 500mg',       'Diabetes',       'Blood sugar control tablets',                           40.00,   95, DATE_ADD(CURDATE(), INTERVAL 320 DAY)),
(8,  'Atorvastatin 10mg',     'Cardiac',        'Cholesterol management tablets',                        75.00,   50, DATE_ADD(CURDATE(), INTERVAL 350 DAY)),
(9,  'Amlodipine 5mg',        'Cardiac',        'Blood pressure control tablets',                        38.00,   72, DATE_ADD(CURDATE(), INTERVAL 310 DAY)),
(10, 'Ibuprofen 400mg',       'Pain & Fever',   'Anti-inflammatory pain relief tablets',                 35.00,   60, DATE_ADD(CURDATE(), INTERVAL 290 DAY)),
(11, 'Montelukast 10mg',      'Respiratory',    'Asthma and allergic rhinitis relief',                  120.00,   25, DATE_ADD(CURDATE(), INTERVAL 260 DAY)),
(12, 'Pantoprazole 40mg',     'Gastro',         'Acidity and GERD relief tablets',                       62.00,   55, DATE_ADD(CURDATE(), INTERVAL 330 DAY)),
(13, 'Vitamin D3 60000 IU',   'Supplements',    'Weekly bone & vitamin D supplement',                    95.00,   30, DATE_ADD(CURDATE(), INTERVAL 420 DAY)),
(14, 'ORS Electrolyte Pack',  'Hydration',      'Oral rehydration salts sachet',                         22.00,  150, DATE_ADD(CURDATE(), INTERVAL 500 DAY)),
(15, 'Diclofenac Gel 30g',    'Orthopedic',     'Topical pain relief gel for joints',                   115.00,    6, DATE_ADD(CURDATE(), INTERVAL 180 DAY)),
(16, 'Expired Cough Syrup',   'Respiratory',    'Sample expired item to test R8 expiry block',           85.00,   15, DATE_SUB(CURDATE(), INTERVAL 10 DAY));

-- Appointments (mixed dates & statuses for realistic queue + 7-day chart)
INSERT INTO appointments (id, patient_id, doctor_id, appointment_date, slot_time, reason, status) VALUES
(1,  1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '10:00:00', 'Chest discomfort & BP check',     'COMPLETED'),
(2,  2, 5, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '11:00:00', 'High fever & body ache',          'COMPLETED'),
(3,  3, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00', 'Routine cardiac follow-up',       'COMPLETED'),
(4,  4, 2, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '15:00:00', 'Skin rash & itching',             'COMPLETED'),
(5,  5, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:30:00', 'Knee pain after running',         'CANCELLED'),
(6,  1, 5, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '12:00:00', 'Seasonal cold and cough',         'COMPLETED'),
(7,  2, 1, CURDATE(),                           '10:00:00', 'Blood pressure review',           'CONFIRMED'),
(8,  1, 1, CURDATE(),                           '10:30:00', 'ECG & follow-up checkup',         'CONFIRMED'),
(9,  3, 1, CURDATE(),                           '11:00:00', 'Palpitations',                    'CONFIRMED'),
(10, 4, 1, CURDATE(),                           '11:30:00', 'Lab report review',               'CONFIRMED'),
(11, 5, 5, CURDATE(),                           '14:30:00', 'Mild fever since yesterday',      'CONFIRMED'),
(12, 1, 2, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '11:00:00', 'Dermatology consultation',        'CONFIRMED');

-- Prescriptions linked to COMPLETED appointments
INSERT INTO prescriptions (id, appointment_id, doctor_id, patient_id, notes) VALUES
(1, 1, 1, 1, 'Monitor BP twice daily. Low salt diet. Review after 2 weeks.'),
(2, 2, 5, 2, 'Drink plenty of warm fluids. Take rest for 3 days.'),
(3, 3, 1, 3, 'Continue cardiac medication regularly. Morning walk 30 mins.'),
(4, 6, 5, 1, 'Avoid cold beverages. Review if fever persists beyond 3 days.');

INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity) VALUES
(1, 9,  '5mg',   'Once daily',   '30 days', 2),
(1, 8,  '10mg',  'Once at night','30 days', 2),
(2, 1,  '650mg', 'Twice daily',  '5 days',  1),
(2, 4,  '500mg', 'Once daily',   '10 days', 1),
(3, 8,  '10mg',  'Once daily',   '30 days', 2),
(4, 1,  '650mg', 'Twice daily',  '3 days',  1),
(4, 2,  '10mg',  'Once at night','5 days',  1);

-- Pharmacy Orders
INSERT INTO orders (id, patient_id, prescription_id, total_amount, status) VALUES
(1, 1, 1, 226.00, 'DELIVERED'),
(2, 2, 2,  77.00, 'PENDING'),
(3, 1, 4,  50.00, 'DELIVERED');

INSERT INTO order_items (order_id, medicine_id, qty, price) VALUES
(1, 9, 2, 38.00),
(1, 8, 2, 75.00),
(2, 1, 1, 32.00),
(2, 4, 1, 45.00),
(3, 1, 1, 32.00),
(3, 2, 1, 18.00);

-- Lab Tests Master
INSERT INTO lab_tests (id, name, description, price, turnaround_hours) VALUES
(1, 'Complete Blood Count (CBC)', 'Measures RBC, WBC, hemoglobin, and platelets',     350.00, 12),
(2, 'Lipid Profile',              'Total cholesterol, HDL, LDL, and triglycerides',   650.00, 24),
(3, 'HbA1c (Glycated Hemoglobin)', '3-month average blood sugar level test',          550.00, 24),
(4, 'Liver Function Test (LFT)',  'SGOT, SGPT, bilirubin, and liver enzymes',         700.00, 24),
(5, 'Thyroid Profile (T3, T4, TSH)', 'Comprehensive thyroid hormone screening',       600.00, 24),
(6, 'Vitamin D (25-OH)',          'Checks vitamin D deficiency levels',               950.00, 36);

-- Lab Bookings
INSERT INTO lab_bookings (id, patient_id, lab_test_id, booking_date, status, report_url) VALUES
(1, 1, 2, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'REPORT_READY',     '/api/lab-bookings/1/report'),
(2, 1, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'SAMPLE_COLLECTED', NULL),
(3, 2, 1, CURDATE(),                           'BOOKED',           NULL),
(4, 3, 3, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'REPORT_READY',     '/api/lab-bookings/4/report');

-- Reviews
INSERT INTO reviews (doctor_id, patient_id, rating, comment) VALUES
(1, 1, 5, 'Dr. Rao explained everything clearly and listened patiently.'),
(1, 3, 5, 'Very thorough cardiac checkup and punctual.'),
(5, 2, 5, 'Quick diagnosis and effective prescription for fever.'),
(2, 4, 5, 'Skin rash cleared up within a week. Highly recommended!');

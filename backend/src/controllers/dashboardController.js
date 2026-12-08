const bcrypt = require('bcryptjs');
const pool = require('../config/db');

exports.getPatientDashboard = async (req, res, next) => {
  try {
    const [pats] = await pool.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (pats.length === 0) return res.status(404).json({ message: 'Patient profile not found.' });
    const patientId = pats[0].id;

    const [[upcomingCount]] = await pool.query(
      "SELECT COUNT(*) AS count FROM appointments WHERE patient_id = ? AND appointment_date >= CURDATE() AND status = 'CONFIRMED'",
      [patientId]
    );
    const [[rxCount]] = await pool.query(
      'SELECT COUNT(*) AS count FROM prescriptions WHERE patient_id = ?',
      [patientId]
    );
    const [[labReadyCount]] = await pool.query(
      "SELECT COUNT(*) AS count FROM lab_bookings WHERE patient_id = ? AND status = 'REPORT_READY'",
      [patientId]
    );
    const [[medSpend]] = await pool.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE patient_id = ? AND status <> 'CANCELLED' AND MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())",
      [patientId]
    );

    const [nextAppts] = await pool.query(
      `SELECT a.id, a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time, a.reason, a.status,
              du.name AS doctor_name, d.specialization, d.consultation_fee
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       WHERE a.patient_id = ? AND a.appointment_date >= CURDATE() AND a.status = 'CONFIRMED'
       ORDER BY a.appointment_date ASC, a.slot_time ASC
       LIMIT 1`,
      [patientId]
    );

    const [recentVisits] = await pool.query(
      `SELECT a.id, a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time, a.reason, a.status,
              du.name AS doctor_name, d.specialization, pr.id AS prescription_id
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.patient_id = ?
       ORDER BY a.appointment_date DESC, a.slot_time DESC
       LIMIT 5`,
      [patientId]
    );

    res.json({
      kpis: {
        upcomingAppointments: upcomingCount.count,
        activePrescriptions: rxCount.count,
        labReportsReady: labReadyCount.count,
        medicineSpendThisMonth: Number(medSpend.total)
      },
      nextAppointment: nextAppts[0] || null,
      recentVisits
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorDashboard = async (req, res, next) => {
  try {
    const [docs] = await pool.query('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
    if (docs.length === 0) return res.status(404).json({ message: 'Doctor profile not found.' });
    const doctorId = docs[0].id;

    const [[todayTotal]] = await pool.query(
      'SELECT COUNT(*) AS count FROM appointments WHERE doctor_id = ? AND appointment_date = CURDATE()',
      [doctorId]
    );
    const [[todayCompleted]] = await pool.query(
      "SELECT COUNT(*) AS count FROM appointments WHERE doctor_id = ? AND appointment_date = CURDATE() AND status = 'COMPLETED'",
      [doctorId]
    );
    const [[todayPending]] = await pool.query(
      "SELECT COUNT(*) AS count FROM appointments WHERE doctor_id = ? AND appointment_date = CURDATE() AND status = 'CONFIRMED'",
      [doctorId]
    );
    const [[totalPatients]] = await pool.query(
      'SELECT COUNT(DISTINCT patient_id) AS count FROM appointments WHERE doctor_id = ?',
      [doctorId]
    );

    const [todaysQueue] = await pool.query(
      `SELECT a.id, a.patient_id, a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time,
              a.reason, a.status, pu.name AS patient_name, pu.phone AS patient_phone,
              p.age AS patient_age, p.gender AS patient_gender, pr.id AS prescription_id
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.doctor_id = ? AND a.appointment_date = CURDATE()
       ORDER BY a.slot_time ASC`,
      [doctorId]
    );

    res.json({
      kpis: {
        todayTotal: todayTotal.count,
        todayCompleted: todayCompleted.count,
        todayPending: todayPending.count,
        totalPatients: totalPatients.count
      },
      todaysQueue
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminDashboard = async (req, res, next) => {
  try {
    const [[patientsCount]] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'PATIENT'");
    const [[doctorsCount]] = await pool.query("SELECT COUNT(*) AS count FROM doctors d JOIN users u ON d.user_id = u.id WHERE u.is_active = TRUE");
    const [[todayAppts]] = await pool.query('SELECT COUNT(*) AS count FROM appointments WHERE appointment_date = CURDATE()');

    const [[consultRevenue]] = await pool.query(
      `SELECT COALESCE(SUM(d.consultation_fee), 0) AS total
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.status = 'COMPLETED'`
    );
    const [[pharmacyRevenue]] = await pool.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status <> 'CANCELLED'"
    );

    // Appointments last 7 days
    const [last7Days] = await pool.query(
      `SELECT DATE_FORMAT(appointment_date, '%Y-%m-%d') AS date,
              DATE_FORMAT(appointment_date, '%a') AS day_label,
              COUNT(*) AS count
       FROM appointments
       WHERE appointment_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()
       GROUP BY appointment_date
       ORDER BY appointment_date ASC`
    );

    // Patients/Appointments by department
    const [byDepartment] = await pool.query(
      `SELECT d.specialization AS department, COUNT(a.id) AS count
       FROM doctors d
       LEFT JOIN appointments a ON a.doctor_id = d.id
       GROUP BY d.specialization
       ORDER BY count DESC`
    );

    const [latestAppointments] = await pool.query(
      `SELECT a.id, a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time, a.status,
              pu.name AS patient_name, du.name AS doctor_name, d.specialization
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       ORDER BY a.created_at DESC
       LIMIT 6`
    );

    const [lowStockMedicines] = await pool.query(
      `SELECT id, name, category, stock, expiry_date, (expiry_date < CURDATE()) AS is_expired
       FROM medicines
       WHERE is_active = TRUE AND (stock < 10 OR expiry_date < CURDATE())
       ORDER BY stock ASC
       LIMIT 6`
    );

    res.json({
      kpis: {
        totalPatients: patientsCount.count,
        totalDoctors: doctorsCount.count,
        todayAppointments: todayAppts.count,
        totalRevenue: Number(consultRevenue.total) + Number(pharmacyRevenue.total)
      },
      appointmentsLast7Days: last7Days,
      byDepartment,
      latestAppointments,
      lowStockMedicines
    });
  } catch (err) {
    next(err);
  }
};

exports.listUsers = async (req, res, next) => {
  try {
    const { role = '', search = '', page = 1, limit = 15 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];
    if (role) {
      conditions.push('u.role = ?');
      params.push(role);
    }
    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.phone) LIKE ?)');
      params.push(term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              d.id AS doctor_id, d.specialization, d.consultation_fee, d.experience_years, d.is_available,
              p.id AS patient_id, p.age, p.gender, p.blood_group
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      data: rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countRows[0].total,
        totalPages: Math.ceil(countRows[0].total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.createStaffUser = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, email, password, phone, role, specialization, qualifications, experience_years, consultation_fee, bio } = req.body;
    if (!name || !email || !password || !phone || !['DOCTOR', 'PHARMACIST'].includes(role)) {
      return res.status(400).json({ message: 'Valid name, email, password, phone, and role (DOCTOR/PHARMACIST) are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await conn.beginTransaction();

    const [uRes] = await conn.query(
      'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), passwordHash, String(phone).trim(), role]
    );

    if (role === 'DOCTOR') {
      const timings = JSON.stringify({ start: '09:00', end: '17:00', slot_minutes: 30, off_days: [0] });
      await conn.query(
        `INSERT INTO doctors (user_id, specialization, qualifications, experience_years, consultation_fee, bio, timings)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          uRes.insertId,
          specialization || 'General Physician',
          qualifications || 'MBBS',
          Number(experience_years) || 1,
          Number(consultation_fee) || 500,
          bio || 'Experienced specialist at MediCare Hospital.',
          timings
        ]
      );
    }

    await conn.commit();
    res.status(201).json({ message: `${role} account created successfully.`, id: uRes.insertId });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.toggleUserActive = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const [users] = await conn.query('SELECT id, role, is_active FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const target = users[0];
    if (target.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }

    const nextActive = !target.is_active;
    await conn.beginTransaction();
    await conn.query('UPDATE users SET is_active = ? WHERE id = ?', [nextActive, target.id]);
    if (target.role === 'DOCTOR') {
      await conn.query('UPDATE doctors SET is_available = ? WHERE user_id = ?', [nextActive, target.id]);
    }
    await conn.commit();

    res.json({ message: `User ${nextActive ? 'activated' : 'deactivated'}.`, is_active: nextActive });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

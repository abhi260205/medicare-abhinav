const pool = require('../config/db');
const { generateDaySlots, isPastDate, isPastSlotToday, getDayOfWeek } = require('../utils/slotHelper');

async function validateSlotForBooking(conn, doctorId, patientId, date, slotTime, excludeAppointmentId = null) {
  // R9: Doctor must exist and be available
  const [docs] = await conn.query(
    'SELECT d.id, d.timings, d.is_available, u.is_active FROM doctors d JOIN users u ON d.user_id = u.id WHERE d.id = ?',
    [doctorId]
  );
  if (docs.length === 0 || !docs[0].is_available || !docs[0].is_active) {
    const err = new Error('Doctor is not available for booking.');
    err.status = 404;
    throw err;
  }

  // R2: Cannot book past date/time or weekly off or outside timings
  if (isPastDate(date)) {
    const err = new Error('Invalid date/slot: cannot book a past date.');
    err.status = 400;
    throw err;
  }

  const { timings, slots } = generateDaySlots(docs[0].timings);
  if (timings.off_days.includes(getDayOfWeek(date))) {
    const err = new Error('Invalid date/slot: doctor is off on this day.');
    err.status = 400;
    throw err;
  }

  const normalizedSlot = slotTime.length === 5 ? `${slotTime}:00` : slotTime;
  const validSlot = slots.find((s) => s.time === normalizedSlot);
  if (!validSlot || isPastSlotToday(date, normalizedSlot)) {
    const err = new Error('Invalid date/slot: outside doctor timings or in the past.');
    err.status = 400;
    throw err;
  }

  // R1: Check if doctor already has an active booking at this date + slot
  const [existingDoctorSlot] = await conn.query(
    `SELECT id FROM appointments
     WHERE doctor_id = ? AND appointment_date = ? AND slot_time = ? AND status <> 'CANCELLED'
     ${excludeAppointmentId ? 'AND id <> ?' : ''}`,
    excludeAppointmentId ? [doctorId, date, normalizedSlot, excludeAppointmentId] : [doctorId, date, normalizedSlot]
  );
  if (existingDoctorSlot.length > 0) {
    const err = new Error('Slot already booked');
    err.status = 409;
    throw err;
  }

  // R3: Patient cannot book if they already have an active appointment at the same date + slot with another doctor
  const [patientOverlap] = await conn.query(
    `SELECT id FROM appointments
     WHERE patient_id = ? AND appointment_date = ? AND slot_time = ? AND status = 'CONFIRMED'
     ${excludeAppointmentId ? 'AND id <> ?' : ''}`,
    excludeAppointmentId ? [patientId, date, normalizedSlot, excludeAppointmentId] : [patientId, date, normalizedSlot]
  );
  if (patientOverlap.length > 0) {
    const err = new Error('You already have an active appointment at this date and time.');
    err.status = 409;
    throw err;
  }

  return normalizedSlot;
}

exports.bookAppointment = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { doctor_id, appointment_date, slot_time, reason, patient_id } = req.body;

    if (!doctor_id || !appointment_date || !slot_time) {
      return res.status(400).json({ message: 'doctor_id, appointment_date, and slot_time are required.' });
    }

    let resolvedPatientId = patient_id;
    if (req.user.role === 'PATIENT') {
      const [pats] = await conn.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
      if (pats.length === 0) {
        return res.status(403).json({ message: 'Patient profile not found.' });
      }
      resolvedPatientId = pats[0].id;
    } else if (!resolvedPatientId) {
      return res.status(400).json({ message: 'patient_id is required.' });
    }

    await conn.beginTransaction();
    const normalizedSlot = await validateSlotForBooking(conn, doctor_id, resolvedPatientId, appointment_date, slot_time);

    const [result] = await conn.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, slot_time, reason, status)
       VALUES (?, ?, ?, ?, ?, 'CONFIRMED')`,
      [resolvedPatientId, doctor_id, appointment_date, normalizedSlot, reason || null]
    );

    await conn.commit();

    const [created] = await pool.query(
      `SELECT a.*, du.name AS doctor_name, d.specialization, d.consultation_fee, pu.name AS patient_name
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON a.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       WHERE a.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message: 'Appointment booked successfully.',
      appointment: created[0]
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.listAppointments = async (req, res, next) => {
  try {
    const { filter = 'all', status = '', search = '', date = '', page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    // R6: Scope by JWT user role
    if (req.user.role === 'PATIENT') {
      conditions.push('p.user_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'DOCTOR') {
      conditions.push('d.user_id = ?');
      params.push(req.user.id);
    }

    if (filter === 'upcoming') {
      conditions.push("a.appointment_date >= CURDATE() AND a.status = 'CONFIRMED'");
    } else if (filter === 'past') {
      conditions.push("(a.appointment_date < CURDATE() OR a.status IN ('COMPLETED', 'CANCELLED', 'NO_SHOW'))");
    } else if (filter === 'today') {
      conditions.push('a.appointment_date = CURDATE()');
    }

    if (date) {
      conditions.push('a.appointment_date = ?');
      params.push(date);
    }

    if (status) {
      conditions.push('a.status = ?');
      params.push(status);
    }

    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(du.name) LIKE ? OR LOWER(pu.name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(a.reason) LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = req.user.role === 'DOCTOR' && (filter === 'today' || date)
      ? 'a.appointment_date ASC, a.slot_time ASC'
      : 'a.appointment_date DESC, a.slot_time DESC';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON a.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT a.id, a.patient_id, a.doctor_id, a.appointment_date,
              TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time,
              a.reason, a.status, a.created_at,
              du.name AS doctor_name, d.specialization, d.consultation_fee,
              pu.name AS patient_name, pu.phone AS patient_phone, p.age AS patient_age, p.gender AS patient_gender,
              pr.id AS prescription_id
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON a.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       ${whereClause}
       ORDER BY ${orderBy}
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

exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const appointmentId = req.params.id;

    const allowedStatuses = ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const [rows] = await pool.query(
      `SELECT a.*, d.user_id AS doctor_user_id, p.user_id AS patient_user_id
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN patients p ON a.patient_id = p.id
       WHERE a.id = ?`,
      [appointmentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const appt = rows[0];

    // R6: Ownership checks
    if (req.user.role === 'PATIENT') {
      if (appt.patient_user_id !== req.user.id) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      if (status !== 'CANCELLED') {
        return res.status(403).json({ message: 'Patients can only cancel appointments.' });
      }
    } else if (req.user.role === 'DOCTOR') {
      if (appt.doctor_user_id !== req.user.id) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      if (!['COMPLETED', 'NO_SHOW'].includes(status)) {
        return res.status(403).json({ message: 'Doctors can only mark appointments Completed or No-show.' });
      }
    }

    // R3: Cannot cancel/modify a Completed appointment
    if (appt.status === 'COMPLETED') {
      return res.status(400).json({ message: 'Cannot change status of a Completed appointment.' });
    }

    await pool.query('UPDATE appointments SET status = ? WHERE id = ?', [status, appointmentId]);
    res.json({ message: `Appointment marked as ${status}.` });
  } catch (err) {
    next(err);
  }
};

exports.rescheduleAppointment = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { appointment_date, slot_time } = req.body;
    const appointmentId = req.params.id;

    if (!appointment_date || !slot_time) {
      return res.status(400).json({ message: 'appointment_date and slot_time are required.' });
    }

    const [rows] = await conn.query(
      `SELECT a.*, p.user_id AS patient_user_id
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       WHERE a.id = ?`,
      [appointmentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const appt = rows[0];
    if (req.user.role === 'PATIENT' && appt.patient_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // R3: Cannot reschedule Completed or Cancelled appointments
    if (appt.status !== 'CONFIRMED') {
      return res.status(400).json({ message: `Cannot reschedule an appointment with status ${appt.status}.` });
    }

    await conn.beginTransaction();
    const normalizedSlot = await validateSlotForBooking(
      conn,
      appt.doctor_id,
      appt.patient_id,
      appointment_date,
      slot_time,
      appointmentId
    );

    await conn.query(
      'UPDATE appointments SET appointment_date = ?, slot_time = ? WHERE id = ?',
      [appointment_date, normalizedSlot, appointmentId]
    );

    await conn.commit();
    res.json({ message: 'Appointment rescheduled successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

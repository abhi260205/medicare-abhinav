const pool = require('../config/db');
const { generateDaySlots, isPastDate, isPastSlotToday, getDayOfWeek } = require('../utils/slotHelper');

// Symptom -> specialization keyword helper for smart search
const SYMPTOM_MAP = {
  fever: 'General Physician',
  cold: 'General Physician',
  cough: 'General Physician',
  chest: 'Cardiologist',
  heart: 'Cardiologist',
  bp: 'Cardiologist',
  skin: 'Dermatologist',
  rash: 'Dermatologist',
  acne: 'Dermatologist',
  child: 'Pediatrician',
  baby: 'Pediatrician',
  bone: 'Orthopedic',
  joint: 'Orthopedic',
  knee: 'Orthopedic',
  headache: 'Neurologist',
  migraine: 'Neurologist'
};

function getTodayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function findNextAvailableSlot(doctorId, timingsRaw) {
  for (let offset = 0; offset < 7; offset++) {
    const dateStr = getTodayStr(offset);
    const { timings, slots } = generateDaySlots(timingsRaw);
    if (timings.off_days.includes(getDayOfWeek(dateStr))) continue;

    const [booked] = await pool.query(
      "SELECT TIME_FORMAT(slot_time, '%H:%i:%s') AS slot_time FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status <> 'CANCELLED'",
      [doctorId, dateStr]
    );
    const bookedSet = new Set(booked.map((b) => b.slot_time));

    for (const s of slots) {
      if (isPastSlotToday(dateStr, s.time)) continue;
      if (!bookedSet.has(s.time)) {
        const prefix = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : dateStr;
        return { date: dateStr, time: s.time, label: `${prefix} ${s.label}` };
      }
    }
  }
  return null;
}

exports.listDoctors = async (req, res, next) => {
  try {
    const {
      search = '',
      specialization = '',
      minExp = 0,
      minRating = 0,
      maxFee = 999999,
      availability = '',
      sort = 'rating',
      page = 1,
      limit = 10,
      includeUnavailable = 'false'
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (pageNum - 1) * limitNum;

    const conditions = ['u.is_active = TRUE'];
    const params = [];

    if (includeUnavailable !== 'true' || !req.user || req.user.role !== 'ADMIN') {
      conditions.push('d.is_available = TRUE');
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      const mappedSpec = SYMPTOM_MAP[term];
      if (mappedSpec) {
        conditions.push('(LOWER(u.name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(d.specialization) = ?)');
        params.push(`%${term}%`, `%${term}%`, mappedSpec.toLowerCase());
      } else {
        conditions.push('(LOWER(u.name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(d.bio) LIKE ?)');
        params.push(`%${term}%`, `%${term}%`, `%${term}%`);
      }
    }

    if (specialization.trim() && specialization !== 'All') {
      conditions.push('LOWER(d.specialization) = ?');
      params.push(specialization.trim().toLowerCase());
    }

    if (Number(minExp) > 0) {
      conditions.push('d.experience_years >= ?');
      params.push(Number(minExp));
    }

    if (Number(minRating) > 0) {
      conditions.push('d.rating >= ?');
      params.push(Number(minRating));
    }

    if (Number(maxFee) < 999999) {
      conditions.push('d.consultation_fee <= ?');
      params.push(Number(maxFee));
    }

    let orderBy = 'd.rating DESC, d.experience_years DESC';
    if (sort === 'fee_asc') orderBy = 'd.consultation_fee ASC';
    else if (sort === 'fee_desc') orderBy = 'd.consultation_fee DESC';
    else if (sort === 'experience') orderBy = 'd.experience_years DESC';

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM doctors d JOIN users u ON d.user_id = u.id ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT d.id, d.user_id, u.name, u.email, u.phone, d.specialization, d.qualifications,
              d.experience_years, d.consultation_fee, d.rating, d.bio, d.timings, d.is_available
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    const enriched = await Promise.all(
      rows.map(async (doc) => {
        const nextSlot = await findNextAvailableSlot(doc.id, doc.timings);
        return { ...doc, nextSlot };
      })
    );

    // Optional availability filter (today / tomorrow)
    let filtered = enriched;
    if (availability === 'today') {
      const today = getTodayStr(0);
      filtered = enriched.filter((d) => d.nextSlot && d.nextSlot.date === today);
    } else if (availability === 'tomorrow') {
      const tomorrow = getTodayStr(1);
      filtered = enriched.filter((d) => d.nextSlot && (d.nextSlot.date === getTodayStr(0) || d.nextSlot.date === tomorrow));
    }

    res.json({
      data: filtered,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT d.id, d.user_id, u.name, u.email, u.phone, d.specialization, d.qualifications,
              d.experience_years, d.consultation_fee, d.rating, d.bio, d.timings, d.is_available
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       WHERE d.id = ? AND u.is_active = TRUE`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    const doctor = rows[0];
    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS patient_name
       FROM reviews r
       JOIN patients p ON r.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE r.doctor_id = ?
       ORDER BY r.created_at DESC`,
      [doctor.id]
    );

    const nextSlot = doctor.is_available ? await findNextAvailableSlot(doctor.id, doctor.timings) : null;

    res.json({ doctor: { ...doctor, nextSlot }, reviews });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Valid date (YYYY-MM-DD) is required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, timings, is_available FROM doctors WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0 || !rows[0].is_available) {
      return res.status(404).json({ message: 'Doctor not found or unavailable.' });
    }

    const doctor = rows[0];
    const { timings, slots } = generateDaySlots(doctor.timings);
    const past = isPastDate(date);
    const offDay = timings.off_days.includes(getDayOfWeek(date));

    if (past || offDay) {
      return res.json({
        date,
        isPast: past,
        isOffDay: offDay,
        slots: []
      });
    }

    const [booked] = await pool.query(
      "SELECT TIME_FORMAT(slot_time, '%H:%i:%s') AS slot_time FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status <> 'CANCELLED'",
      [doctor.id, date]
    );
    const bookedSet = new Set(booked.map((b) => b.slot_time));

    const resultSlots = slots.map((s) => {
      const isBooked = bookedSet.has(s.time);
      const isPastTime = isPastSlotToday(date, s.time);
      return {
        time: s.time,
        label: s.label,
        available: !isBooked && !isPastTime,
        reason: isBooked ? 'Booked' : isPastTime ? 'Past' : null
      };
    });

    res.json({
      date,
      isPast: false,
      isOffDay: false,
      slots: resultSlots
    });
  } catch (err) {
    next(err);
  }
};

exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const doctorId = req.params.id;
    const ratingNum = Number(rating);

    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    const [pats] = await pool.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (pats.length === 0) {
      return res.status(403).json({ message: 'Only patients can submit reviews.' });
    }
    const patientId = pats[0].id;

    // Verify patient has at least one COMPLETED visit with this doctor
    const [visits] = await pool.query(
      "SELECT id FROM appointments WHERE doctor_id = ? AND patient_id = ? AND status = 'COMPLETED' LIMIT 1",
      [doctorId, patientId]
    );
    if (visits.length === 0) {
      return res.status(403).json({ message: 'You can only review a doctor after completing an appointment.' });
    }

    await pool.query(
      'INSERT INTO reviews (doctor_id, patient_id, rating, comment) VALUES (?, ?, ?, ?)',
      [doctorId, patientId, ratingNum, comment || null]
    );

    // Recalculate doctor's average rating
    await pool.query(
      'UPDATE doctors SET rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE doctor_id = ?) WHERE id = ?',
      [doctorId, doctorId]
    );

    res.status(201).json({ message: 'Review submitted successfully.' });
  } catch (err) {
    next(err);
  }
};

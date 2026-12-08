const pool = require('../config/db');

exports.createPrescription = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { appointment_id, notes, items } = req.body;
    if (!appointment_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'appointment_id and at least one medicine item are required.' });
    }

    // R5: Verify appointment exists and belongs to this doctor
    const [appts] = await conn.query(
      `SELECT a.id, a.doctor_id, a.patient_id, a.status, d.user_id AS doctor_user_id
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = ?`,
      [appointment_id]
    );

    if (appts.length === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const appt = appts[0];
    if (req.user.role === 'DOCTOR' && appt.doctor_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only write prescriptions for your own appointments.' });
    }

    const [existing] = await conn.query('SELECT id FROM prescriptions WHERE appointment_id = ?', [appointment_id]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Prescription already exists for this appointment.' });
    }

    await conn.beginTransaction();

    // Auto-mark appointment COMPLETED if doctor writes Rx while still CONFIRMED
    if (appt.status === 'CONFIRMED') {
      await conn.query("UPDATE appointments SET status = 'COMPLETED' WHERE id = ?", [appointment_id]);
    }

    const [rxResult] = await conn.query(
      'INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, notes) VALUES (?, ?, ?, ?)',
      [appointment_id, appt.doctor_id, appt.patient_id, notes || null]
    );
    const prescriptionId = rxResult.insertId;

    for (const item of items) {
      if (!item.medicine_id || !item.dose || !item.frequency || !item.duration) {
        await conn.rollback();
        return res.status(400).json({ message: 'Each medicine item requires medicine_id, dose, frequency, and duration.' });
      }
      const qty = Math.max(1, Number(item.quantity) || 1);
      await conn.query(
        `INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [prescriptionId, item.medicine_id, item.dose, item.frequency, item.duration, qty]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Prescription created successfully.', id: prescriptionId });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.listPrescriptions = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    // R6: Scope by role
    if (req.user.role === 'PATIENT') {
      conditions.push('p.user_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'DOCTOR') {
      conditions.push('d.user_id = ?');
      params.push(req.user.id);
    }

    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(du.name) LIKE ? OR LOWER(pu.name) LIKE ? OR LOWER(pr.notes) LIKE ?)');
      params.push(term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM prescriptions pr
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON pr.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT pr.id, pr.appointment_id, pr.notes, pr.created_at,
              a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time, a.reason,
              du.name AS doctor_name, d.specialization, d.qualifications,
              pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender
       FROM prescriptions pr
       JOIN appointments a ON pr.appointment_id = a.id
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON pr.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       ${whereClause}
       ORDER BY pr.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    // Attach items for each prescription
    const rxIds = rows.map((r) => r.id);
    let itemsByRx = {};
    if (rxIds.length > 0) {
      const [items] = await pool.query(
        `SELECT pi.*, m.name AS medicine_name, m.price, m.stock, m.expiry_date
         FROM prescription_items pi
         JOIN medicines m ON pi.medicine_id = m.id
         WHERE pi.prescription_id IN (?)`,
        [rxIds]
      );
      for (const it of items) {
        if (!itemsByRx[it.prescription_id]) itemsByRx[it.prescription_id] = [];
        itemsByRx[it.prescription_id].push(it);
      }
    }

    const data = rows.map((r) => ({ ...r, items: itemsByRx[r.id] || [] }));

    res.json({
      data,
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

exports.getPrescriptionById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT pr.*, a.appointment_date, TIME_FORMAT(a.slot_time, '%H:%i:%s') AS slot_time, a.reason,
              du.name AS doctor_name, d.specialization, d.qualifications, d.user_id AS doctor_user_id,
              pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender, p.user_id AS patient_user_id
       FROM prescriptions pr
       JOIN appointments a ON pr.appointment_id = a.id
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users du ON d.user_id = du.id
       JOIN patients p ON pr.patient_id = p.id
       JOIN users pu ON p.user_id = pu.id
       WHERE pr.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Prescription not found.' });
    }

    const rx = rows[0];
    if (req.user.role === 'PATIENT' && rx.patient_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    if (req.user.role === 'DOCTOR' && rx.doctor_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const [items] = await pool.query(
      `SELECT pi.*, m.name AS medicine_name, m.price, m.stock, m.expiry_date
       FROM prescription_items pi
       JOIN medicines m ON pi.medicine_id = m.id
       WHERE pi.prescription_id = ?`,
      [rx.id]
    );

    res.json({ prescription: { ...rx, items } });
  } catch (err) {
    next(err);
  }
};

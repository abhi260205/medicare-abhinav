const pool = require('../config/db');

exports.listLabTests = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];
    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ?)');
      params.push(term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM lab_tests ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM lab_tests ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`,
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

exports.bookLabTest = async (req, res, next) => {
  try {
    const { lab_test_id, booking_date, patient_id } = req.body;
    if (!lab_test_id) {
      return res.status(400).json({ message: 'lab_test_id is required.' });
    }

    let resolvedPatientId = patient_id;
    if (req.user.role === 'PATIENT') {
      const [pats] = await pool.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
      if (pats.length === 0) return res.status(403).json({ message: 'Patient profile not found.' });
      resolvedPatientId = pats[0].id;
    } else if (!resolvedPatientId) {
      return res.status(400).json({ message: 'patient_id is required.' });
    }

    const [tests] = await pool.query('SELECT id FROM lab_tests WHERE id = ?', [lab_test_id]);
    if (tests.length === 0) {
      return res.status(404).json({ message: 'Lab test not found.' });
    }

    const dateToBook = booking_date || new Date().toISOString().slice(0, 10);
    const [result] = await pool.query(
      "INSERT INTO lab_bookings (patient_id, lab_test_id, booking_date, status) VALUES (?, ?, ?, 'BOOKED')",
      [resolvedPatientId, lab_test_id, dateToBook]
    );

    res.status(201).json({ message: 'Lab test booked successfully.', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.listLabBookings = async (req, res, next) => {
  try {
    const { status = '', search = '', page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    if (req.user.role === 'PATIENT') {
      conditions.push('p.user_id = ?');
      params.push(req.user.id);
    }
    if (status) {
      conditions.push('lb.status = ?');
      params.push(status);
    }
    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(lt.name) LIKE ? OR LOWER(u.name) LIKE ?)');
      params.push(term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM lab_bookings lb
       JOIN lab_tests lt ON lb.lab_test_id = lt.id
       JOIN patients p ON lb.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT lb.*, lt.name AS test_name, lt.price, lt.turnaround_hours, u.name AS patient_name
       FROM lab_bookings lb
       JOIN lab_tests lt ON lb.lab_test_id = lt.id
       JOIN patients p ON lb.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       ${whereClause}
       ORDER BY lb.created_at DESC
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

exports.updateLabBookingStatus = async (req, res, next) => {
  try {
    const { status, report_url } = req.body;
    if (!['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY'].includes(status)) {
      return res.status(400).json({ message: 'Invalid lab booking status.' });
    }

    const defaultReportUrl =
      status === 'REPORT_READY'
        ? report_url || `/api/lab-bookings/${req.params.id}/report`
        : report_url || null;

    const [result] = await pool.query(
      'UPDATE lab_bookings SET status = ?, report_url = COALESCE(?, report_url) WHERE id = ?',
      [status, defaultReportUrl, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lab booking not found.' });
    }
    res.json({ message: `Lab booking updated to ${status}.` });
  } catch (err) {
    next(err);
  }
};

exports.downloadLabReport = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT lb.*, lt.name AS test_name, u.name AS patient_name, p.user_id AS patient_user_id
       FROM lab_bookings lb
       JOIN lab_tests lt ON lb.lab_test_id = lt.id
       JOIN patients p ON lb.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE lb.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lab booking not found.' });
    }
    const booking = rows[0];
    if (req.user.role === 'PATIENT' && booking.patient_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    if (booking.status !== 'REPORT_READY') {
      return res.status(400).json({ message: 'Report is not ready yet.' });
    }

    res.json({
      report: {
        booking_id: booking.id,
        patient_name: booking.patient_name,
        test_name: booking.test_name,
        booking_date: booking.booking_date,
        status: booking.status,
        summary: 'All tested parameters are within normal reference ranges. Consult your physician for clinical correlation.',
        verified_by: 'MediCare Central Diagnostics Lab',
        generated_at: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
};

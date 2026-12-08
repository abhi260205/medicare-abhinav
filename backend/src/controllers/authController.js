const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

exports.register = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, email, password, phone, age, gender, blood_group, address } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Name, email, password, and phone are required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (!PHONE_REGEX.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Phone must be a valid 10-digit number.' });
    }

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await conn.beginTransaction();
    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), passwordHash, String(phone).trim(), 'PATIENT']
    );
    const userId = userResult.insertId;

    await conn.query(
      'INSERT INTO patients (user_id, age, gender, blood_group, address) VALUES (?, ?, ?, ?, ?)',
      [userId, age || null, gender || 'Other', blood_group || null, address || null]
    );

    await conn.commit();

    const user = { id: userId, name: name.trim(), email: email.trim().toLowerCase(), role: 'PATIENT' };
    const token = signToken(user);

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, phone, role, is_active FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, phone, role, is_active, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = users[0];
    let profile = null;

    if (user.role === 'DOCTOR') {
      const [docs] = await pool.query('SELECT * FROM doctors WHERE user_id = ?', [user.id]);
      profile = docs[0] || null;
    } else if (user.role === 'PATIENT') {
      const [pats] = await pool.query('SELECT * FROM patients WHERE user_id = ?', [user.id]);
      profile = pats[0] || null;
    }

    res.json({ user, profile });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, phone, age, gender, blood_group, address, allergies, emergency_contact,
            specialization, qualifications, experience_years, consultation_fee, bio, timings } = req.body;

    if (phone && !PHONE_REGEX.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Phone must be a valid 10-digit number.' });
    }

    await conn.beginTransaction();

    if (name || phone) {
      await conn.query(
        'UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?',
        [name ? name.trim() : null, phone ? String(phone).trim() : null, req.user.id]
      );
    }

    if (req.user.role === 'PATIENT') {
      await conn.query(
        `UPDATE patients SET
          age = COALESCE(?, age),
          gender = COALESCE(?, gender),
          blood_group = COALESCE(?, blood_group),
          address = COALESCE(?, address),
          allergies = COALESCE(?, allergies),
          emergency_contact = COALESCE(?, emergency_contact)
        WHERE user_id = ?`,
        [age ?? null, gender ?? null, blood_group ?? null, address ?? null, allergies ?? null, emergency_contact ?? null, req.user.id]
      );
    } else if (req.user.role === 'DOCTOR') {
      if (consultation_fee !== undefined && Number(consultation_fee) < 0) {
        await conn.rollback();
        return res.status(400).json({ message: 'Consultation fee cannot be negative.' });
      }
      await conn.query(
        `UPDATE doctors SET
          specialization = COALESCE(?, specialization),
          qualifications = COALESCE(?, qualifications),
          experience_years = COALESCE(?, experience_years),
          consultation_fee = COALESCE(?, consultation_fee),
          bio = COALESCE(?, bio),
          timings = COALESCE(?, timings)
        WHERE user_id = ?`,
        [
          specialization ?? null,
          qualifications ?? null,
          experience_years ?? null,
          consultation_fee ?? null,
          bio ?? null,
          timings ? JSON.stringify(timings) : null,
          req.user.id
        ]
      );
    }

    await conn.commit();
    res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

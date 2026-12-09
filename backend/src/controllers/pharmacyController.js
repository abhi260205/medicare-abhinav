const pool = require('../config/db');

exports.listMedicines = async (req, res, next) => {
  try {
    const { search = '', category = '', lowStock = 'false', inStock = 'false', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = ['is_active = TRUE', 'expiry_date > DATE_ADD(CURDATE(), INTERVAL 30 DAY)'];
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)');
      params.push(term, term, term);
    }

    if (category.trim() && category !== 'All') {
      conditions.push('LOWER(category) = ?');
      params.push(category.trim().toLowerCase());
    }

    if (lowStock === 'true') {
      conditions.push('stock < 10');
    }
    if (inStock === 'true') {
      conditions.push('stock > 0');
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM medicines ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT id, name, category, description, price, stock, expiry_date, is_active,
              (stock < 10) AS is_low_stock,
              (expiry_date < CURDATE()) AS is_expired
       FROM medicines
       ${whereClause}
       ORDER BY name ASC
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

exports.createMedicine = async (req, res, next) => {
  try {
    const { name, category, description, price, stock, expiry_date } = req.body;
    if (!name || !category || price === undefined || stock === undefined || !expiry_date) {
      return res.status(400).json({ message: 'name, category, price, stock, and expiry_date are required.' });
    }
    if (Number(price) < 0 || Number(stock) < 0) {
      return res.status(400).json({ message: 'Price and stock must be >= 0.' });
    }

    const [result] = await pool.query(
      'INSERT INTO medicines (name, category, description, price, stock, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), category.trim(), description || null, Number(price), Number(stock), expiry_date]
    );

    res.status(201).json({ message: 'Medicine added.', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateMedicine = async (req, res, next) => {
  try {
    const { name, category, description, price, stock, expiry_date } = req.body;
    if (price !== undefined && Number(price) < 0) {
      return res.status(400).json({ message: 'Price must be >= 0.' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock must be >= 0.' });
    }

    const [result] = await pool.query(
      `UPDATE medicines SET
        name = COALESCE(?, name),
        category = COALESCE(?, category),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        stock = COALESCE(?, stock),
        expiry_date = COALESCE(?, expiry_date)
       WHERE id = ? AND is_active = TRUE`,
      [name ?? null, category ?? null, description ?? null, price ?? null, stock ?? null, expiry_date ?? null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }
    res.json({ message: 'Medicine updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteMedicine = async (req, res, next) => {
  try {
    // Soft delete to preserve prescription_items & order_items history
    const [result] = await pool.query('UPDATE medicines SET is_active = FALSE WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }
    res.json({ message: 'Medicine removed.' });
  } catch (err) {
    next(err);
  }
};

exports.createOrder = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { prescription_id, items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one medicine.' });
    }

    const [pats] = await conn.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (pats.length === 0) {
      return res.status(403).json({ message: 'Patient profile not found.' });
    }
    const patientId = pats[0].id;

    await conn.beginTransaction();

    let totalAmount = 0;
    const verifiedItems = [];

    for (const item of items) {
      const qty = Number(item.qty);
      if (!item.medicine_id || !qty || qty < 1) {
        await conn.rollback();
        return res.status(400).json({ message: 'Each item requires medicine_id and qty >= 1.' });
      }

      // Lock row for update to prevent race condition on stock
      const [meds] = await conn.query(
        'SELECT id, name, price, stock, expiry_date, is_active, (expiry_date < CURDATE()) AS is_expired FROM medicines WHERE id = ? FOR UPDATE',
        [item.medicine_id]
      );

      if (meds.length === 0 || !meds[0].is_active) {
        await conn.rollback();
        return res.status(404).json({ message: `Medicine #${item.medicine_id} not found.` });
      }

      const med = meds[0];

      // R8: Expired medicines cannot be ordered
      if (med.is_expired) {
        await conn.rollback();
        return res.status(400).json({ message: `${med.name} is expired and cannot be ordered.` });
      }

      // R4: Stock never goes negative
      if (med.stock === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `${med.name} is out of stock.` });
      }
      if (qty > med.stock) {
        await conn.rollback();
        return res.status(400).json({ message: `Only ${med.stock} left in stock for ${med.name}.` });
      }

      await conn.query('UPDATE medicines SET stock = stock - ? WHERE id = ?', [qty, med.id]);
      totalAmount += Number(med.price) * qty;
      verifiedItems.push({ medicine_id: med.id, qty, price: Number(med.price) });
    }

    const [orderRes] = await conn.query(
      'INSERT INTO orders (patient_id, prescription_id, total_amount, status) VALUES (?, ?, ?, ?)',
      [patientId, prescription_id || null, totalAmount.toFixed(2), 'PENDING']
    );
    const orderId = orderRes.insertId;

    for (const vi of verifiedItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, medicine_id, qty, price) VALUES (?, ?, ?, ?)',
        [orderId, vi.medicine_id, vi.qty, vi.price]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Order placed successfully.', order_id: orderId, total_amount: totalAmount });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.listOrders = async (req, res, next) => {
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
      conditions.push('o.status = ?');
      params.push(status);
    }

    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(u.name) LIKE ? OR CAST(o.id AS CHAR) LIKE ?)');
      params.push(term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM orders o
       JOIN patients p ON o.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       ${whereClause}`,
      params
    );

    const [orders] = await pool.query(
      `SELECT o.*, u.name AS patient_name, u.phone AS patient_phone
       FROM orders o
       JOIN patients p ON o.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    const orderIds = orders.map((o) => o.id);
    let itemsByOrder = {};
    if (orderIds.length > 0) {
      const [items] = await pool.query(
        `SELECT oi.*, m.name AS medicine_name
         FROM order_items oi
         JOIN medicines m ON oi.medicine_id = m.id
         WHERE oi.order_id IN (?)`,
        [orderIds]
      );
      for (const it of items) {
        if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
        itemsByOrder[it.order_id].push(it);
      }
    }

    res.json({
      data: orders.map((o) => ({ ...o, items: itemsByOrder[o.id] || [] })),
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

exports.updateOrderStatus = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { status } = req.body;
    if (!['PENDING', 'DELIVERED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const [orders] = await conn.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    const order = orders[0];

    await conn.beginTransaction();

    // Restore stock if cancelling a non-cancelled order
    if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
      const [items] = await conn.query('SELECT medicine_id, qty FROM order_items WHERE order_id = ?', [order.id]);
      for (const it of items) {
        await conn.query('UPDATE medicines SET stock = stock + ? WHERE id = ?', [it.qty, it.medicine_id]);
      }
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, order.id]);
    await conn.commit();
    res.json({ message: `Order status updated to ${status}.` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

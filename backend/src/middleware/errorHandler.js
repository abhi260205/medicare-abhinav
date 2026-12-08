/**
 * Global Express error handler.
 * Formats errors consistently as { message, status, timestamp }.
 */
function errorHandler(err, req, res, next) {
  console.error('[API Error]', err);

  // MySQL duplicate entry (e.g., unique email or active_slot_key)
  if (err.code === 'ER_DUP_ENTRY') {
    const isSlot = err.message && err.message.includes('uq_active_doctor_slot');
    return res.status(409).json({
      message: isSlot ? 'Slot already booked' : 'Duplicate record already exists',
      status: 409,
      timestamp: new Date().toISOString()
    });
  }

  // MySQL check constraint violation (e.g., stock >= 0)
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({
      message: 'Constraint violation: invalid value',
      status: 400,
      timestamp: new Date().toISOString()
    });
  }

  const status = err.status || 500;
  const message = err.message || 'Internal server error';

  res.status(status).json({
    message,
    status,
    timestamp: new Date().toISOString()
  });
}

module.exports = errorHandler;

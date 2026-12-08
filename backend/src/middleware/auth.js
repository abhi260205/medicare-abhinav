const jwt = require('jsonwebtoken');

/**
 * Verifies Bearer JWT token and attaches req.user = { id, email, role, name }
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Authentication required. Missing Bearer token.',
      status: 401,
      timestamp: new Date().toISOString()
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      message: 'Invalid or expired token.',
      status: 401,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Role-Based Access Control middleware.
 * Usage: authorize('ADMIN', 'DOCTOR')
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
        status: 401,
        timestamp: new Date().toISOString()
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
        status: 403,
        timestamp: new Date().toISOString()
      });
    }
    next();
  };
}

module.exports = { authenticate, authorize };

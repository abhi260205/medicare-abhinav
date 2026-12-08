const express = require('express');
const router = express.Router();
const labController = require('../controllers/labController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/lab-tests', authenticate, labController.listLabTests);
router.post('/lab-bookings', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), labController.bookLabTest);
router.get('/lab-bookings', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), labController.listLabBookings);
router.patch('/lab-bookings/:id/status', authenticate, authorize('ADMIN', 'PHARMACIST'), labController.updateLabBookingStatus);
router.get('/lab-bookings/:id/report', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), labController.downloadLabReport);

module.exports = router;

const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, authorize('PATIENT', 'ADMIN'), appointmentController.bookAppointment);
router.get('/', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), appointmentController.listAppointments);
router.patch('/:id/status', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), appointmentController.updateStatus);
router.patch('/:id/reschedule', authenticate, authorize('PATIENT', 'ADMIN'), appointmentController.rescheduleAppointment);

module.exports = router;

const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { authenticate, authorize } = require('../middleware/auth');

// Public/authenticated doctor search & profile
router.get('/', doctorController.listDoctors);
router.get('/:id', doctorController.getDoctorById);
router.get('/:id/slots', doctorController.getDoctorSlots);
router.post('/:id/reviews', authenticate, authorize('PATIENT'), doctorController.addReview);

module.exports = router;

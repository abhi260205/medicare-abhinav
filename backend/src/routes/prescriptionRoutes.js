const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, authorize('DOCTOR', 'ADMIN'), prescriptionController.createPrescription);
router.get('/', authenticate, authorize('PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'), prescriptionController.listPrescriptions);
router.get('/:id', authenticate, authorize('PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'), prescriptionController.getPrescriptionById);

module.exports = router;

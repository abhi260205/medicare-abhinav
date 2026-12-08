const express = require('express');
const router = express.Router();
const pharmacyController = require('../controllers/pharmacyController');
const { authenticate, authorize } = require('../middleware/auth');

// Medicines
router.get('/medicines', authenticate, pharmacyController.listMedicines);
router.post('/medicines', authenticate, authorize('PHARMACIST', 'ADMIN'), pharmacyController.createMedicine);
router.put('/medicines/:id', authenticate, authorize('PHARMACIST', 'ADMIN'), pharmacyController.updateMedicine);
router.delete('/medicines/:id', authenticate, authorize('PHARMACIST', 'ADMIN'), pharmacyController.deleteMedicine);

// Orders
router.post('/orders', authenticate, authorize('PATIENT'), pharmacyController.createOrder);
router.get('/orders', authenticate, authorize('PATIENT', 'PHARMACIST', 'ADMIN'), pharmacyController.listOrders);
router.patch('/orders/:id/status', authenticate, authorize('PHARMACIST', 'ADMIN'), pharmacyController.updateOrderStatus);

module.exports = router;

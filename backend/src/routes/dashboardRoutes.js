const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard/patient', authenticate, authorize('PATIENT'), dashboardController.getPatientDashboard);
router.get('/dashboard/doctor', authenticate, authorize('DOCTOR'), dashboardController.getDoctorDashboard);
router.get('/dashboard/admin', authenticate, authorize('ADMIN'), dashboardController.getAdminDashboard);

router.get('/admin/users', authenticate, authorize('ADMIN'), dashboardController.listUsers);
router.post('/admin/staff', authenticate, authorize('ADMIN'), dashboardController.createStaffUser);
router.patch('/admin/users/:id/toggle', authenticate, authorize('ADMIN'), dashboardController.toggleUserActive);

module.exports = router;

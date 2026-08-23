import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { getDoctors, markDoctorLeave } from '../controllers/adminController';

const router = express.Router();

router.use(authenticate);
router.use(authorize(['ADMIN']));

router.get('/doctors', getDoctors);
router.post('/doctors/:id/leave', markDoctorLeave);

export default router;

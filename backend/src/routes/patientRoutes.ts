import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { searchDoctors, holdSlot, bookAppointment, getAppointments } from '../controllers/patientController';

const router = express.Router();

router.use(authenticate);
router.use(authorize(['PATIENT']));

router.get('/doctors', searchDoctors);
router.post('/appointments/hold', holdSlot);
router.post('/appointments/book', bookAppointment);
router.get('/appointments', getAppointments);

export default router;

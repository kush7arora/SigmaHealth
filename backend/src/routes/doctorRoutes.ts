import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { getAppointments, submitNotes } from '../controllers/doctorController';

const router = express.Router();

router.use(authenticate);
router.use(authorize(['DOCTOR']));

router.get('/appointments', getAppointments);
router.post('/appointments/:id/notes', submitNotes);

export default router;

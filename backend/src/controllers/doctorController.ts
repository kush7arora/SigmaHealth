import { Request, Response } from 'express';
import prisma from '../db';
import { AuthRequest } from '../middlewares/authMiddleware';
import { generatePostVisitSummary } from '../services/llmService';

export const getAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await prisma.appointment.findMany({
      where: { doctorId: req.user!.id },
      include: { patient: true, medicalRecord: true },
      orderBy: { startTime: 'asc' }
    });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const submitNotes = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const appointmentId = req.params.id;
    const { notes, prescription } = req.body;
    const doctorId = req.user!.id;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { medicalRecord: true }
    });

    if (!appointment || appointment.doctorId !== doctorId) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    const postVisitSummary = await generatePostVisitSummary(notes, prescription);

    await prisma.$transaction(async (tx) => {
      await tx.medicalRecord.update({
        where: { appointmentId },
        data: {
          postVisitNotes: notes,
          prescription: prescription,
          postVisitSummary
        }
      });

      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: 'COMPLETED' }
      });
    });

    res.json({ message: 'Notes submitted and summary generated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

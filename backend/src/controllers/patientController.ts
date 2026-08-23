import { Request, Response } from 'express';
import prisma from '../db';
import { AuthRequest } from '../middlewares/authMiddleware';
import { generatePreVisitSummary } from '../services/llmService';

export const searchDoctors = async (req: Request, res: Response) => {
  try {
    const { specialization } = req.query;
    const doctors = await prisma.user.findMany({
      where: {
        role: 'DOCTOR',
        ...(specialization && {
          doctorProfile: {
            specialization: { contains: String(specialization), mode: 'insensitive' }
          }
        })
      },
      include: { doctorProfile: true },
    });
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const holdSlot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { doctorId, startTime, endTime } = req.body;
    const patientId = req.user!.id;

    // Concurrency control: prevent double-booking using a transaction with serializable isolation or explicit checks
    const hold = await prisma.$transaction(async (tx) => {
      // Check if slot is already taken (SCHEDULED or HOLD that hasn't expired)
      const existing = await tx.appointment.findFirst({
        where: {
          doctorId,
          startTime: new Date(startTime),
          OR: [
            { status: 'SCHEDULED' },
            { status: 'HOLD', expiresAt: { gt: new Date() } }
          ]
        }
      });

      if (existing) {
        throw new Error('Slot not available');
      }

      // Check if doctor is on leave
      const leaveDate = new Date(startTime);
      leaveDate.setHours(0, 0, 0, 0);
      
      const doctorProfile = await tx.doctorProfile.findUnique({ where: { userId: doctorId } });
      if (doctorProfile) {
        const onLeave = await tx.leave.findFirst({
          where: { doctorProfileId: doctorProfile.id, date: leaveDate }
        });
        if (onLeave) throw new Error('Doctor is on leave');
      }

      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes hold

      return await tx.appointment.create({
        data: {
          patientId,
          doctorId,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          status: 'HOLD',
          expiresAt
        }
      });
    });

    res.json(hold);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const bookAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { appointmentId, symptoms } = req.body;
    const patientId = req.user!.id;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true, patient: true }
    });

    if (!appointment || appointment.patientId !== patientId || appointment.status !== 'HOLD') {
      res.status(400).json({ error: 'Invalid or expired hold' });
      return;
    }

    if (appointment.expiresAt && appointment.expiresAt < new Date()) {
      res.status(400).json({ error: 'Hold expired' });
      return;
    }

    // Generate Pre-visit summary
    const summary = await generatePreVisitSummary(symptoms);

    // Update appointment and create medical record
    await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: 'SCHEDULED', expiresAt: null }
      });

      await tx.medicalRecord.create({
        data: {
          appointmentId,
          symptoms: summary.rawSymptoms,
          preVisitSummary: summary.preVisitSummary,
          urgencyLevel: summary.urgencyLevel
        }
      });

      // Queue Confirmation Notification
      await tx.notificationQueue.create({
        data: {
          type: 'BOOKING_CONFIRMATION',
          payload: JSON.stringify({
            appointmentId,
            patientEmail: appointment.patient.email,
            doctorEmail: appointment.doctor.email,
            patientName: appointment.patient.name,
            doctorName: appointment.doctor.name,
            startTime: appointment.startTime,
            endTime: appointment.endTime,
          })
        }
      });
    });

    res.json({ message: 'Appointment booked successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await prisma.appointment.findMany({
      where: { patientId: req.user!.id },
      include: { doctor: true, medicalRecord: true },
      orderBy: { startTime: 'desc' }
    });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

import { Request, Response } from 'express';
import prisma from '../db';

export const getDoctors = async (req: Request, res: Response) => {
  try {
    const doctors = await prisma.user.findMany({
      where: { role: 'DOCTOR' },
      include: { doctorProfile: true },
    });
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const markDoctorLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const doctorId = req.params.id; // user ID of doctor
    const { date } = req.body; // YYYY-MM-DD
    
    const leaveDate = new Date(date);
    const startOfDay = new Date(leaveDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(leaveDate.setHours(23, 59, 59, 999));

    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: doctorId }
    });

    if (!doctorProfile) {
      res.status(404).json({ error: 'Doctor not found' });
      return;
    }

    // Use transaction to ensure data integrity
    await prisma.$transaction(async (tx) => {
      // 1. Create leave record
      await tx.leave.create({
        data: {
          doctorProfileId: doctorProfile.id,
          date: startOfDay,
        }
      });

      // 2. Find affected appointments
      const affectedAppointments = await tx.appointment.findMany({
        where: {
          doctorId: doctorId,
          startTime: { gte: startOfDay, lte: endOfDay },
          status: 'SCHEDULED'
        },
        include: { patient: true, doctor: true }
      });

      // 3. Cancel appointments and queue notifications
      for (const appt of affectedAppointments) {
        await tx.appointment.update({
          where: { id: appt.id },
          data: { status: 'CANCELLED' }
        });

        // Queue email notification
        await tx.notificationQueue.create({
          data: {
            type: 'CANCELLATION',
            payload: JSON.stringify({
              patientEmail: appt.patient.email,
              doctorName: appt.doctor.name,
              date: appt.startTime,
              eventId: appt.calendarEventId
            })
          }
        });
      }
    });

    res.json({ message: 'Leave marked and affected appointments cancelled' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

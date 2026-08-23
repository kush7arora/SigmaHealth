import cron from 'node-cron';
import prisma from '../db';
import { sendEmail } from '../services/emailService';
import { createCalendarEvent, deleteCalendarEvent } from '../services/calendarService';

export const startCronJobs = () => {
  // 1. Clean up expired holds every minute
  cron.schedule('* * * * *', async () => {
    try {
      const result = await prisma.appointment.deleteMany({
        where: {
          status: 'HOLD',
          expiresAt: { lt: new Date() }
        }
      });
      if (result.count > 0) {
        console.log(`Cleaned up ${result.count} expired holds.`);
      }
    } catch (error) {
      console.error('Error cleaning up holds:', error);
    }
  });

  // 2. Process Notification Queue every minute
  cron.schedule('* * * * *', async () => {
    try {
      const pendingNotifications = await prisma.notificationQueue.findMany({
        where: { status: 'PENDING', retryCount: { lt: 3 } },
        take: 50 // Process in batches
      });

      for (const notification of pendingNotifications) {
        try {
          const payload = JSON.parse(notification.payload);
          
          if (notification.type === 'BOOKING_CONFIRMATION') {
            const { patientEmail, doctorEmail, patientName, doctorName, startTime, endTime } = payload;
            
            // Send Emails
            await sendEmail(patientEmail, 'Appointment Confirmed', `Your appointment with Dr. ${doctorName} is confirmed for ${new Date(startTime).toLocaleString()}.`);
            await sendEmail(doctorEmail, 'New Appointment', `You have a new appointment with ${patientName} on ${new Date(startTime).toLocaleString()}.`);
            
            // Create Calendar Event
            const eventId = await createCalendarEvent(
              `Appointment: ${patientName} & Dr. ${doctorName}`,
              `Healthcare Appointment`,
              new Date(startTime),
              new Date(endTime),
              [patientEmail, doctorEmail]
            );

            if (eventId) {
              await prisma.appointment.update({
                where: { id: payload.appointmentId },
                data: { calendarEventId: eventId }
              });
            }
          } else if (notification.type === 'CANCELLATION') {
            const { patientEmail, doctorName, date, eventId } = payload;
            
            await sendEmail(patientEmail, 'Appointment Cancelled', `Your appointment with Dr. ${doctorName} on ${new Date(date).toLocaleString()} has been cancelled as the doctor is on leave.`);
            
            if (eventId) {
              await deleteCalendarEvent(eventId);
            }
          }

          // Mark as completed
          await prisma.notificationQueue.update({
            where: { id: notification.id },
            data: { status: 'COMPLETED' }
          });
        } catch (error: any) {
          console.error(`Error processing notification ${notification.id}:`, error);
          await prisma.notificationQueue.update({
            where: { id: notification.id },
            data: { 
              retryCount: { increment: 1 },
              error: error.message,
              ...(notification.retryCount >= 2 ? { status: 'FAILED' } : {})
            }
          });
        }
      }
    } catch (error) {
      console.error('Error processing notification queue:', error);
    }
  });
};

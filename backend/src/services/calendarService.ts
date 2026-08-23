import { google } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'http://localhost:3000/api/auth/calendar/callback'
);

if (process.env.GOOGLE_REFRESH_TOKEN) {
  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN
  });
}

const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

export const createCalendarEvent = async (summary: string, description: string, startTime: Date, endTime: Date, attendeeEmails: string[]) => {
  if (!process.env.GOOGLE_REFRESH_TOKEN) {
    console.warn("No Google Refresh Token provided. Skipping calendar event creation.");
    return null;
  }

  try {
    const event = {
      summary,
      description,
      start: {
        dateTime: startTime.toISOString(),
        timeZone: 'UTC', // Ensure timezones match your requirements
      },
      end: {
        dateTime: endTime.toISOString(),
        timeZone: 'UTC',
      },
      attendees: attendeeEmails.map(email => ({ email })),
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      sendUpdates: 'all' // Sends email notifications to attendees
    });

    return response.data.id;
  } catch (error) {
    console.error('Error creating calendar event:', error);
    throw error;
  }
};

export const deleteCalendarEvent = async (eventId: string) => {
  if (!process.env.GOOGLE_REFRESH_TOKEN) return;

  try {
    await calendar.events.delete({
      calendarId: 'primary',
      eventId,
      sendUpdates: 'all'
    });
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    throw error;
  }
};

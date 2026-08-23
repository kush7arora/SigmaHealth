import express from 'express';
import { register, login } from '../controllers/authController';
import { google } from 'googleapis';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

router.get('/calendar', (req, res) => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'http://localhost:3000/api/auth/calendar/callback'
  );
  
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.events'],
  });
  res.redirect(url);
});

router.get('/calendar/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      'http://localhost:3000/api/auth/calendar/callback'
    );
    const { tokens } = await oauth2Client.getToken(code as string);
    res.send(`<h1>Refresh Token:</h1><p>${tokens.refresh_token}</p><p>Copy this into your .env file.</p>`);
  } catch (error) {
    res.status(500).send('Error retrieving tokens');
  }
});

export default router;

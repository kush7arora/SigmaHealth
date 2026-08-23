# Healthcare Appointment & Follow-up Manager

A comprehensive healthcare appointment booking platform with role-based portals (Admin, Doctor, Patient), AI-powered visit summaries, and integrated email & Google Calendar notifications.

## Architecture

- **Backend**: Node.js, Express, TypeScript, Prisma, PostgreSQL
- **Frontend**: React, Vite, TypeScript, Tailwind CSS
- **AI**: OpenRouter API for LLM integrations
- **Background Jobs**: Node-cron for notifications, reminders, and expired slot cleanups.

## Setup Guide

### Prerequisites
- Node.js (v18+)
- PostgreSQL Database (e.g., local, Render, Neon, Supabase)
- OpenRouter API Key
- Google Cloud Project with Calendar API enabled (OAuth 2.0 Credentials)
- Email Provider (SMTP credentials)

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
4. Run Prisma migrations to set up the database schema:
   ```bash
   npx prisma migrate dev --name init
   ```
5. Start the backend server:
   ```bash
   npm run dev
   ```

### 2. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

### Google Calendar Setup Steps
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Navigate to **APIs & Services > Library** and enable the **Google Calendar API**.
4. Go to **APIs & Services > Credentials** and click **Create Credentials > OAuth client ID**.
5. Select **Web application**. Add `http://localhost:3000/api/auth/calendar/callback` to the Authorized redirect URIs.
6. Copy the `Client ID` and `Client Secret` into your backend `.env` file.
7. To get the `Refresh Token`, you need to authenticate once. A helper route is provided at `/api/auth/calendar` which will redirect you to Google to consent, and return a refresh token you can paste into `.env`.

---

## .env.example

```env
# Database Configuration
DATABASE_URL="postgresql://user:password@localhost:5432/healthcare?schema=public"

# JWT Secret for Authentication
JWT_SECRET="super-secret-key-change-in-production"

# OpenRouter Configuration (LLM)
OPENROUTER_API_KEY="your-openrouter-api-key"

# Email Configuration (SMTP)
SMTP_HOST="smtp.ethereal.email"
SMTP_PORT=587
SMTP_USER="your-email@example.com"
SMTP_PASS="your-email-password"

# Google Calendar OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
GOOGLE_REFRESH_TOKEN="your-google-refresh-token"
```

---

## API Documentation

### Auth
- `POST /api/auth/register` - Register a new user (Patient or Doctor)
- `POST /api/auth/login` - Login and get JWT token

### Admin
- `GET /api/admin/doctors` - Get all doctors
- `POST /api/admin/doctors/:id/leave` - Mark doctor on leave (auto-cancels appointments)

### Doctor
- `GET /api/doctor/appointments` - Get assigned appointments
- `POST /api/doctor/appointments/:id/notes` - Submit post-visit notes & generate summary

### Patient
- `GET /api/patient/doctors` - Search doctors by specialization
- `POST /api/patient/appointments/hold` - Soft-hold a slot
- `POST /api/patient/appointments/book` - Confirm booking & generate pre-visit summary
- `GET /api/patient/appointments` - View upcoming/past appointments

---

## LLM Prompts Used

**Pre-visit Summary:**
> "Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: <symptoms>"

**Post-visit Summary:**
> "Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>"

---

## Database Schema (Prisma)

Please refer to `backend/prisma/schema.prisma` for the exact schema definition, which includes `User`, `DoctorProfile`, `Leave`, `Appointment`, `MedicalRecord`, and `NotificationQueue` tables.

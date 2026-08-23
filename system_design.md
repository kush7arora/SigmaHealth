# System Design: Healthcare Appointment & Follow-up Manager

## 1. Double-Booking Prevention
**Challenge:** Multiple patients might attempt to book the same slot simultaneously. If the system only checks availability at the application level, race conditions could result in double-booked appointments.
**Solution:** We leverage PostgreSQL's ACID compliance and row-level locking capabilities. 
- When a booking request is initiated, the system starts a database transaction.
- It uses the `SELECT ... FOR UPDATE` isolation strategy when checking the `DoctorProfile` or the existing `Appointment` records for that specific time slot. This places a lock on the rows, meaning any concurrent transaction trying to read or modify the same slot for the same doctor will block until the first transaction completes.
- If the slot is open, the appointment is inserted, and the transaction commits. If another transaction blocked waiting for the row lock, it will read the newly inserted appointment once the first transaction commits and subsequently reject the second booking.

## 2. Slot Hold Mechanism
**Challenge:** Patients need time to fill out the pre-visit symptom form without losing the slot they just selected.
**Solution:** We implement a "Soft Hold" mechanism.
- When a patient selects a slot, an `Appointment` record is created with a status of `HOLD` and an `expiresAt` timestamp (e.g., 10 minutes from now).
- This is performed within a transaction (as described above) to prevent others from holding or booking the same slot.
- A background cron job runs every minute to clean up expired holds by deleting `Appointment` records where `status = 'HOLD'` and `expiresAt < NOW()`.
- Once the patient completes the symptom form and confirms, the status is updated to `SCHEDULED` in the database.

## 3. Doctor Leave Conflict Handling
**Challenge:** A doctor goes on leave on a day they already have scheduled appointments.
**Solution:** 
- When an Admin marks a doctor on leave for a specific date, a database transaction is initiated.
- The transaction queries all `SCHEDULED` appointments for that doctor that fall within the leave period.
- These appointments are updated to `CANCELLED` status.
- Crucially, the transaction also inserts records into a `NotificationQueue` table for each affected patient. This ensures that the intent to notify is durably stored in the database even if the email service is temporarily down.
- Once the transaction commits, an async worker picks up the `NotificationQueue` records and dispatches the cancellation emails. This cascading approach guarantees data consistency and prevents the admin interface from hanging while hundreds of emails are sent.

## 4. Notification Failure Handling
**Challenge:** External APIs for emails (SMTP) and Google Calendar can fail due to rate limits or network issues. The core booking flow should not break due to an external service failure.
**Solution:**
- We implement an Outbox pattern using a `NotificationQueue` table.
- When an appointment is confirmed, instead of sending the email and calendar invite synchronously in the API request, the system inserts a job into the `NotificationQueue` (e.g., `type: 'BOOKING_CONFIRMATION'`, `payload: {...}`).
- A background worker (using Node.js `node-cron` or a dedicated queue like BullMQ, though we will use `node-cron` scanning a DB table for simplicity in this architecture) polls the `NotificationQueue` for jobs with `status = 'PENDING'`.
- If an email or Calendar API call fails, the job's `retryCount` is incremented, and `status` remains `PENDING` (with exponential backoff logic if desired). If it succeeds, the status becomes `COMPLETED`.
- **LLM Failures:** Similarly, if the OpenRouter LLM fails to generate a summary during the pre-visit or post-visit step, the raw text (symptoms or notes) is saved, and a default fallback message is provided to the doctor/patient. The application gracefully degrades rather than throwing a 500 error.

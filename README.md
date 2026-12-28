# EduSphere
**Learn. Practice. Create. Achieve.**

EduSphere is a role-based learning platform starter for students, lecturers and administrators. This repository contains a working full-stack MVP with SQLite persistence and a responsive browser interface.

## Included modules
- Account registration and sign-in with role-specific access (student, lecturer, admin).
- Google Identity Services sign-in (requires a Google OAuth Web client ID).
- Password reset workflow with single-use, expiring hashed tokens and SMTP email delivery.
- User profile editing and authenticated password changes.
- Course creation and student enrolment.
- Digital library, document uploads/downloads, search and bookmarks.
- Assignment publishing, submissions, and lecturer grading/feedback.
- Research project stages and progress tracking.
- Practice quizzes with server-side scoring.
- Timed examinations with server-enforced deadlines, objective auto-marking, theory responses and lecturer marking queue.
- Video lesson catalogue with secure HTTPS links and per-student completion tracking.
- Research supervisor assignment, project discussion and feedback notifications.
- Direct messaging inbox with periodic refresh, read status, and optional email alerts.
- In-app notification centre plus optional SMTP email delivery for announcements and messages.
- Email verification tokens and verification links; optionally enforce verified email at login.
- Certificate issuance, unique verification codes and public certificate verification endpoint.
- Role-aware learning/platform analytics.
- Announcements and basic direct messaging API.
- Personal calendar events and in-app notification records for announcements.
- AI study assistant adapter for an OpenAI-compatible chat-completions endpoint.
- Admin user management and basic platform statistics.
- Responsive UI, EduSphere brand icon, and light/dark appearance toggle.

## Requirements
- Node.js 20 or later (18.17+ may work).
- npm.
- A persistent writable disk for SQLite and uploads.

## Run locally
```bash
cp .env.example .env
```
Generate a long random secret and set it as `JWT_SECRET` in `.env`. Then:
```bash
npm install
npm start
```

To create the first administrator in production (after installing dependencies):
```bash
npm run create-admin -- admin@example.com "Admin Name" "Use-a-unique-strong-password"
```
Open http://localhost:3000.

## Demo accounts
These are for local evaluation only. All three use `ChangeMe123!`:
- `admin@edusphere.local`
- `lecturer@edusphere.local`
- `student@edusphere.local`

**Demo accounts are created only outside production.** Production starts without demo accounts; create the first administrator with `npm run create-admin -- admin@example.com "Admin Name" "A-strong-password"`.

## Google sign-in setup
1. Create a project in Google Cloud Console.
2. Configure the OAuth consent screen and create an OAuth 2.0 Client ID of type **Web application**.
3. Add your deployed origin to Authorized JavaScript origins (for local testing, `http://localhost:3000`).
4. Put the client ID in `.env` as `GOOGLE_CLIENT_ID` and restart the server.
5. The browser obtains a Google ID token; the server verifies its signature and audience before linking or creating an account. New Google users are created as students by default.

## Password recovery email setup
Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `APP_ORIGIN` in `.env`. Reset tokens expire after 30 minutes, are stored as SHA-256 hashes, and can only be used once. In development without SMTP, the reset link is printed to the server console. In production, configure SMTP; do not rely on console links.

## Phase 2 modules
- Timed exams: lecturers create exams through the Timed examinations area. Questions are supplied as JSON. Use `{ "type": "mcq", "text": "...", "options": ["A", "B"], "answer": 0 }` for objective questions and `{ "type": "theory", "text": "..." }` for manually graded questions. Students start an attempt, receive a server-recorded deadline, and submit responses. Theory marking is available to lecturers/admins.
- Video learning: lecturers publish an HTTPS video URL; students can open the lesson and mark it complete. Video hosting/streaming is external and must be supplied by the institution.
- Research supervision: lecturers/admins assign a lecturer to a student's project. The student and assigned supervisor can exchange feedback in the project discussion.
- Messaging: inbox refreshes every 10 seconds while open (near-real-time polling, not WebSocket push). SMTP can send message alerts.
- Notifications: in-app records are stored in the database; SMTP can email announcement and message notifications.
- Certificates: lecturers/admins issue certificates to students; students can view their certificates and verify codes at `/api/certificates/verify/:code`.
- Analytics: students see personal progress metrics; lecturers/admins see aggregate platform metrics.
- Email verification: new registrations generate verification links. Set `REQUIRE_EMAIL_VERIFICATION=true` to block password login until verified. Google accounts are marked verified by Google's signed identity response.

## AI assistant setup
Set `AI_API_URL`, `AI_API_KEY`, and optionally `AI_MODEL` to a trusted OpenAI-compatible chat-completions endpoint. Keep all keys on the server. Never put provider secrets in browser JavaScript.

## Docker / Render deployment starter
A `Dockerfile`, `.dockerignore`, and `render.yaml` are included as deployment starting points. The production service does not create publicly known demo accounts; provision an administrator using the CLI command above. Configure a persistent disk and set `DATA_DIR` and `UPLOAD_DIR` to paths on that disk. Configure `JWT_SECRET`, `APP_ORIGIN`, Google OAuth and SMTP values in the hosting dashboard. Do not commit `.env` or secrets.

## Production deployment checklist
This project is a strong MVP foundation, not a certified production LMS. Before inviting a school or real users:
- Use HTTPS and a strict `APP_ORIGIN`; configure reverse-proxy and secure cookie/token strategy.
- Replace SQLite with managed PostgreSQL for multi-instance deployments and add schema migrations.
- Set a strong unique `JWT_SECRET`; rotate it securely and shorten/review token lifetime.
- Configure SMTP, Google OAuth authorized origins, and AI provider keys as needed.
- Remove/change demo accounts and establish admin account provisioning.
- Set `REQUIRE_EMAIL_VERIFICATION=true`, configure SMTP, and test registration/verification/password-reset delivery end to end.
- Add malware scanning, content-type verification, per-user file access rules, quotas, and private object storage for uploads.
- Add audit logs, database backups/restore drills, monitoring, error reporting, and automated tests.
- Complete load, abuse, accessibility and security testing for the new timed exam, grading, messaging, notification, supervision, certificate and analytics modules. Messaging currently uses polling rather than WebSockets; video delivery is external; certificate PDF generation and advanced exam question authoring remain future enhancements.
- Conduct a security review, privacy/data-retention review, accessibility review, and load testing.

## Important notes
- Public registration supports student and lecturer roles; admin accounts must be provisioned privately.
- Password reset requests intentionally return the same message whether or not an account exists.
- Google sign-in requires the server-side `GOOGLE_CLIENT_ID` configuration.
- File uploads are limited to 15 MB and a basic extension allowlist; that is not a substitute for malware scanning or content validation.
- Calendar is a personal event foundation, not a recurring institutional timetable. Notifications are in-app plus optional SMTP email; browser push is not included.
- This is an expanded MVP and deployment starter, not a production-certified LMS. Run `npm install`, configure credentials, test all roles and workflows, and complete a security review before real institutional use.

# EduSphere – Google Sign-In + Role-aware Registration Update

## What this package contains

| File | Purpose |
|------|---------|
| `server.js` | Hardened Google ID-token verification (RFC 9700 aligned), shorter JWTs (2h), stricter auth rate-limit & CORS, student/lecturer registration fields |
| `public/app.js` | Role-aware signup UI logic, Google button improvements, logout cleanup |
| `public/index.html` | Differentiated signup form: Student vs Lecturer fields |
| `.env.example` | Updated with `JWT_EXPIRES_IN`, CORS and Google notes |

## Student vs Lecturer signup

**Student** sees:
- Full name, email, password
- Programme / Course of study (optional)
- Department (optional)
- Level / Year (optional)

**Lecturer** sees:
- Full name, email, password
- Department (**required**)
- Staff / Employee ID (optional)
- Title / Rank (optional)
- Note that lecturer accounts may need admin approval

**Google Sign-In** continues to create a **student** account by default (safest). Lecturers should use the email registration form or be promoted by an admin.

## How to apply

1. Download and unzip this package.
2. In your existing EduSphere project root:
   - Replace `server.js`
   - Replace `public/app.js`
   - Replace `public/index.html` (or merge the auth form section)
   - Merge the new keys from `.env.example` into your `.env`
3. Restart the server: `npm start`
4. Set `GOOGLE_CLIENT_ID` in `.env` and add your origin to Google Cloud Console → Authorized JavaScript origins.

## Security highlights applied

- Google ID token: signature + audience + **issuer** + verified email + stable `google_sub` linking
- JWT default lifetime reduced to **2 hours** (`JWT_EXPIRES_IN`)
- Dedicated rate limit on `/api/auth`
- Production CORS requires exact `APP_ORIGIN`

# CareFlow CMS: Clinic Management SaaS

Open `index.html` to view the public website. Use **Sign Up** to create a clinic,
pay (simulated) to activate it, then log in as the receptionist.

Demo super admin: `admin@codeaibc.com` / `admin123` (opens `admin/index.html`).

## How to run
1. Open `index.html` in the live preview, or serve the folder with any static server.
2. Sign up a clinic, complete the PKR 6,000 payment, then login.
3. The receptionist adds doctors and patients, and books appointments (double booking is blocked).
4. Doctors record visits and prescriptions. Patients book and view their own data.
5. For the real Django + PostgreSQL backend, see `server/README.md`.

## Structure
- `css/stylex.css`: all styling (StyleX).
- `js/db.js`: tenant-scoped data store.
- `js/api.js`: AJAX/fetch-style routes.
- `js/services/`: auth, clinic, billing handlers.
- `app/`: receptionist, doctor, patient, blocked pages.
- `admin/`: super admin panel.
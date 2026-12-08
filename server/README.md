# Django + PostgreSQL backend (run locally)

The hosted preview runs the static front-end (HTML/JS/CSS) with a built-in
simulated database. This folder explains how to run the real backend on your PC.

## 1. Install
```
python -m venv venv
source venv/bin/activate        (Windows: venv\Scripts\activate)
pip install django psycopg2-binary python-dotenv
```

## 2. Create the PostgreSQL database
```
createdb clinic_cms
```
Create a `.env` file in `server/`:
```
DB_NAME=clinic_cms
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432
SECRET_KEY=change-me
```

## 3. Main Django parts
- `server/config/settings.py`: reads `.env`, uses `django.db.backends.postgresql`.
- `server/clinic/models.py`: `Tenant`, `Plan`, `User` (role field), `Patient`,
  `Doctor`, `Appointment` (unique_together = doctor, date, time, status not cancelled),
  `Visit`, `Prescription`, `Payment`, `ContactMessage`. Every model has `tenant`.
- `server/clinic/middleware.py`: blocks tenants whose subscription is unpaid/expired.
- `server/clinic/api.py`: JSON endpoints (`fetch` calls) that filter by `request.user.tenant`.

## 4. Run
```
python manage.py makemigrations clinic
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

## Security notes
- Passwords use Django's PBKDF2 hashers (never stored in plain text).
- Every query filters by `tenant=request.user.tenant`.
- Use HTTPS and a strong `SECRET_KEY` in production.
- JazzCash / EasyPaisa / card: connect the real gateway in `clinic/payments.py`.
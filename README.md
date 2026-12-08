# Jewellery Business Portal

The frontend and backend are two separate projects:

| Folder | Stack | Runs on |
| --- | --- | --- |
| [`backend/`](backend) | Laravel 12 (PHP 8.2+), Sanctum token auth, SQLite | http://localhost:8000 |
| [`frontend/`](frontend) | React 19 + Vite, React Router | http://localhost:5173 |

## What works now

- Responsive login page (email + password, show/hide password, error messages).
- After login the user goes to a protected dashboard. Without a token they are sent back to the login page.
- The login stays after a page refresh (token in `localStorage`), and **Log out** deletes the token on the server.

## Requirements

- PHP 8.2 or newer with the `pdo_sqlite` extension, and Composer
- Node.js 20.19+ or 22.12+, and npm

## 1. Backend setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed     # creates database/database.sqlite and the demo user
php artisan serve              # http://localhost:8000
```

On Windows PowerShell, use `copy .env.example .env` instead of `cp`.
If `migrate` asks whether to create the SQLite database, answer **yes**.

## 2. Frontend setup

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env           # VITE_API_URL=http://localhost:8000
npm run dev                    # http://localhost:5173
```

## Demo login

| Email | Password |
| --- | --- |
| `admin@example.com` | `password` |

The demo user comes from `backend/database/seeders/DatabaseSeeder.php`. Change it before you use this anywhere real.

## API

| Method | URL | Auth | What it does |
| --- | --- | --- | --- |
| POST | `/api/login` | — | Takes `email` and `password`, returns `{ token, user }`. Max 10 tries per minute. |
| GET | `/api/user` | Bearer token | Returns the logged-in user. |
| POST | `/api/logout` | Bearer token | Deletes the current token. |

CORS only allows the origin in `FRONTEND_URL` in `backend/.env` (default `http://localhost:5173`). Separate several origins with commas.

## Tests

```bash
cd backend
php artisan test
```

# Backend (Laravel 12 API)

JSON API for the frontend. Login uses Laravel Sanctum API tokens.

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed   # demo user: admin@example.com / password
php artisan serve            # http://localhost:8000
php artisan test
```

## Files

- `routes/api.php` – `POST /api/login`, `GET /api/user`, `POST /api/logout`
- `app/Http/Controllers/Api/AuthController.php` – login, current user, logout
- `config/cors.php` – allows only the origins in `FRONTEND_URL`
- `database/seeders/DatabaseSeeder.php` – demo user
- `tests/Feature/AuthTest.php` – tests for the login flow

See the [main README](../README.md) for the full setup.

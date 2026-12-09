# Backend (Laravel 12 API)

JSON API for the frontend. Login uses Laravel Sanctum API tokens. The database is SQLite.

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed                  # demo user: admin@example.com / password
php artisan db:seed --class=DemoSeeder      # optional sample properties and people
php artisan serve                           # http://localhost:8000
php artisan test
```

## Files

- `routes/api.php`: all API routes. Everything except login needs a token.
- `app/Http/Controllers/Api/`
  - `AuthController.php`: login, current user, logout.
  - `PropertyController.php`: properties, with validation.
  - `PropertyPartnerController.php`: add, change and remove partners; divide the price equally.
  - `PaymentController.php`: add and delete payments.
  - `PersonController.php`: people, with photo uploads and CNIC checks.
  - `DashboardController.php`: counts and money totals.
- `app/Models/`:
  - `Property`: `totals()` gives paid, still due, and price not given to anyone.
  - `PropertyPartner`: one person's share in one property; paid, left, extra and status.
  - `Payment`.
  - `Person`: deletes the person's photo files when the person is deleted.
- `app/Enums/PropertyType.php`: `plot`, `house`, `shop`.
- `app/Http/Resources/`: the JSON shape of each model. Photo links are signed and stop working after 1–2 hours.
- `database/migrations/`: `people`, `properties`, `property_partners`, `payments`.
- `database/seeders/`: `DatabaseSeeder` (demo user) and `DemoSeeder` (sample data, not run by default).
- `tests/Feature/`: `AuthTest`, `PropertyTest`, `PartnerPaymentTest`, `PersonTest`, `CorsTest`.
- `config/cors.php`: which frontend may call the API (`FRONTEND_URL`). Browsers may remember the answer for 2 hours (`max_age`), which saves an extra request before each API call.
- `app/Providers/AppServiceProvider.php`: outside production, loading a relation row by row inside a list (the "N+1" problem) throws an error. Use `with()`, `withSum()` or `withCount()` instead.

For a server: `composer install --no-dev --optimize-autoloader`, then `php artisan optimize` after every update, and turn on PHP's OPcache.

On your own computer, OPcache makes every API call much faster too. XAMPP ships with it switched off: in `C:\xampp\php\php.ini`, remove the `;` in front of `zend_extension=opcache`, then restart `php artisan serve`.

## Photos

Uploads go to the private `local` disk: `storage/app/private/people/`. They are not public. Laravel's built-in `storage.local` route serves them, and only through signed links. Git ignores the folder, so back it up together with `database/database.sqlite`.

See the [main README](../README.md) for the full setup and the API list.

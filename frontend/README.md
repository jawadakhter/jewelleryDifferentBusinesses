# Frontend (React + Vite)

React 19 app with the login page and the dashboard. It talks to the Laravel API at `VITE_API_URL` (see `.env.example`).

```bash
npm install
cp .env.example .env
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
```

## Files

- `src/api.js` – fetch wrapper; adds the Bearer token and turns API errors into `ApiError`.
- `src/auth/` – `AuthProvider` (login, logout, loads the user on refresh) and the `useAuth()` hook.
- `src/components/RouteGuards.jsx` – `RequireAuth` (only logged-in users) and `GuestOnly` (only guests).
- `src/pages/Login.jsx`, `src/pages/Dashboard.jsx` – the two pages.
- `src/index.css` – all styles, mobile first.

See the [main README](../README.md) for the full setup.

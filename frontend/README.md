# Frontend (React + Vite)

React 19 app for the portal. It talks to the Laravel API at `VITE_API_URL` (see `.env.example`).

- **HeroUI v3**: components (buttons, forms, dialogs, tabs, toasts).
- **Tailwind CSS 4**: layout and the colour theme.
- **TanStack Query**: loads data from the API, caches it and refreshes it after changes.
- **framer-motion**: page and list animations.
- **lucide-react**: icons. **React Router**: pages.

```bash
npm install
cp .env.example .env
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
```

## Files

- `src/lib/api.js`: fetch wrapper for JSON and file uploads. It adds the Bearer token, turns API errors into `ApiError`, and logs out when the token stops working.
- `src/lib/queries.js`: the query client, query keys, data hooks (`useProperties`, `useProperty`, `usePeople`, `usePerson`, `useDashboard`), and `useApiMutation`.
- `src/lib/format.js`: money (`Rs 1,500,000`), lakh and crore, dates, CNIC format.
- `src/lib/image.js`: shrinks photos in the browser before upload.
- `src/lib/constants.js`: property types and payment status labels.
- `src/auth/`: `AuthProvider` (login, logout, loads the user on refresh) and the `useAuth()` hook.
- `src/components/`
  - `AppLayout.jsx`: header with navigation, and a bottom navigation bar on phones.
  - `RouteGuards.jsx`: pages only for logged-in users, or only for guests.
  - `ui.jsx`: small shared pieces (page header, stats, status chip, avatar, empty, loading and error states).
  - `MoneyField.jsx`: amount input with commas and a "15 lakh" hint.
  - `ImagePicker.jsx`: photo picker with preview.
  - `ConfirmDialog.jsx`: confirmation dialog.
- `src/pages/`
  - `Login.jsx` and `Dashboard.jsx`.
  - `properties/`: list, add/edit form, detail page, and the partner and payment dialogs.
  - `people/`: list, add/edit form with photos, detail page.
- `src/index.css`: Tailwind and HeroUI styles, and the colour theme.

See the [main README](../README.md) for the full setup.

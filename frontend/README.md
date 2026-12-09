# Frontend (React + Vite)

React 19 app for the portal. It talks to the Laravel API at `VITE_API_URL` (see `.env.example`).

- **HeroUI v3**: components (buttons, forms, dialogs, tabs, toasts).
- **Tailwind CSS 4**: layout and the colour theme.
- **TanStack Query**: loads data from the API, caches it and refreshes it after changes.
- **framer-motion**: page and list animations.
- **lucide-react**: icons. **React Router**: pages.
- **Poppins** (`@fontsource/poppins`): the font, served with the app. Only the Latin letters in weights 400–700 are included.

```bash
npm install
cp .env.example .env
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
```

## Files

- `src/lib/api.js`: fetch wrapper for JSON and file uploads. It adds the Bearer token, turns API errors into `ApiError`, and logs out when the token stops working.
- `src/lib/queries.js`: the query client, query keys, data hooks (`useProperties`, `useProperty`, `usePeople`, `usePerson`, `useDashboard`), `usePrefetch` (starts loading a page when the pointer reaches its card), and `useApiMutation`.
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
  - `index.js`: every page is loaded on demand (`React.lazy`), and `preloadPages()` downloads the rest when the browser is idle.
  - `Login.jsx` and `Dashboard.jsx`.
  - `properties/`: list, add/edit form, detail page, and the partner and payment dialogs.
  - `people/`: list, add/edit form with photos, detail page.
- `src/index.css`: Tailwind and HeroUI styles, the colour theme, and the Poppins font setting.
- `vite.config.js`: puts React and the router in their own cached file, and preloads the Poppins files the first screen needs.

Cards that show amounts use Tailwind container queries (`@container`). When a card is narrow, each amount goes on its own line instead of being cut off.

See the [main README](../README.md) for the full setup.

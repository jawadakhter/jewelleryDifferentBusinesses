# Frontend (React + Vite)

React 19 app for the portal. It talks to the Laravel API at `VITE_API_URL` (see `.env.example`). `npm run build` uses `.env.production` instead, where `VITE_API_URL=/` means the API is on the same address as the app (as on the live server).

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
  - `AppLayout.jsx`: the sidebar (brand, page links, account menu), the toast messages, and the page area. From 1024px (`lg`) the sidebar stays on screen; narrower screens get a top bar whose menu button slides the same sidebar in (HeroUI `Drawer`). It is loaded on demand, so the login screen does not download it.
    The page area is a CSS container named `page`. In signed-in pages use `page-md:` and `page-lg:` (defined in `index.css`) instead of `md:` and `lg:`, so layouts follow the width left beside the sidebar, not the screen width.
  - `RouteGuards.jsx`: pages only for logged-in users, or only for guests.
  - `ui.jsx`: small shared pieces (page header, stats, status chip, avatar, empty, loading and error states). Use its `CardTitle` instead of `Card.Title`: it is an `<h2>`, the right level under a page's `<h1>`.
  - `MoneyField.jsx`: amount input with commas and a "15 lakh" hint.
  - `ImagePicker.jsx`: photo picker with preview.
  - `ConfirmDialog.jsx`: confirmation dialog.
- `src/pages/`
  - `index.js`: every page (and `AppLayout`) is loaded on demand (`React.lazy`), and `preloadPages()` downloads the rest when the browser is idle.
  - `Login.jsx` and `Dashboard.jsx`.
  - `properties/`: list, add/edit form, detail page, and the partner and payment dialogs.
  - `people/`: list, add/edit form with photos, detail page.
- `src/index.css`: Tailwind, the HeroUI styles the app uses, the colour theme, and the Poppins font setting. Only the HeroUI components in use are imported; when you use a new one, add its stylesheet to the list there. The status colours (paid, partly paid, not paid) are darker than HeroUI's so text in them stays readable (at least 4.5:1 contrast).
- `vite.config.js`: puts React and the router in their own cached file, preloads the Poppins files the first screen needs, and adds a `preconnect` to the API server when it is on another address.

Cards that show amounts use Tailwind container queries (`@container`). When a card is narrow, each amount goes on its own line instead of being cut off.

See the [main README](../README.md) for the full setup.

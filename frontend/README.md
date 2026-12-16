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
- `src/lib/queries.js`: the query client, query keys, data hooks (`useProperties`, `useProperty`, `usePeople`, `usePerson`, `useSales`, `useSale`, `useCashbook`, `useDashboard`), `usePrefetch` (starts loading a page when the pointer reaches its card), and `useApiMutation`.
- `src/lib/format.js`: money (`Rs 1,500,000`), lakh and crore, profit or loss in words, dates (a server time is shown as the day it was in Karachi), CNIC format.
- `src/lib/image.js`: shrinks photos in the browser before upload, as WebP where the browser can make it (the server saves every photo as WebP in any case).
- `src/lib/constants.js`: property types and payment status labels.
- `src/lib/toast.js`: pop-up messages (`toast.success`, `toast.danger`) that stay on screen longer than HeroUI's 4 seconds. Import `toast` from here, not from HeroUI.
- `src/auth/`: `AuthProvider` (login, logout, loads the user on refresh) and the `useAuth()` hook.
- `src/components/`
  - `AppLayout.jsx`: the sidebar (brand, page links, who is signed in, Log out button), the toast messages, and the page area. From 1024px (`lg`) the sidebar stays on screen; narrower screens get a top bar whose **Menu** button slides the same sidebar in (HeroUI `Drawer`). It is loaded on demand, so the login screen does not download it.
    The page area is a CSS container named `page`, as wide as the screen allows (no narrow centre column). In signed-in pages use `page-sm:`, `page-md:` and `page-lg:` (defined in `index.css`) instead of `sm:`, `md:` and `lg:`, so layouts follow the width left beside the sidebar, not the screen width.
  - `RouteGuards.jsx`: pages only for logged-in users, or only for guests.
  - `ui.jsx`: small shared pieces (page header, stats, status chip, avatar, empty, loading and error states, and `FormActions`, the Save and Cancel row under a form). Use its `CardTitle` instead of `Card.Title`: it is an `<h2>`, the right level under a page's `<h1>`.
  - `MoneyField.jsx`: amount input with commas and a "15 lakh" hint.
  - `ImagePicker.jsx`: photo picker with preview.
  - `ConfirmDialog.jsx`: confirmation dialog.
  - `FormModal.jsx`: the dialog with a form inside, and its Cancel / Save row.
  - `ChoiceGroup.jsx`: one choice out of a few, as a row of large rounded buttons (report filters, commission).
- `src/pages/`
  - `index.js`: every page (and `AppLayout`) is loaded on demand (`React.lazy`), and `preloadPages()` downloads the rest when the browser is idle.
  - `Login.jsx`, `Dashboard.jsx` and `AccountPage.jsx` (password, name and email).
  - `properties/`: list, add/edit form, detail page, and the partner and payment dialogs.
  - `people/`: list, add/edit form with photos, detail page.
  - `sales/`: list, the sale form (four numbered steps, with the result worked out while typing by `saleMath.js`, the same rules as the server), the sale page, and the money received / given back dialogs.
  - `reports/`: `ReportsPage.jsx` (the tabs), one file per report (Properties, People, Sales, Money in & out), `ReportParts.jsx` (the frame, filters, tables and cards they share), and `reportData.js`, which builds the rows, the periods and writes the Excel (CSV) file. A report is a table on a wide page and on paper, cards on a phone. Only the open report loads its data.
- `src/index.css`: Tailwind, the HeroUI styles the app uses, the colour theme, the sizes for older users, and the Poppins font setting. Only the HeroUI components in use are imported; when you use a new one, add its stylesheet to the list there. The status colours (paid, partly paid, not paid) are darker than HeroUI's so text in them stays readable (at least 4.5:1 contrast).
- `vite.config.js`: puts React and the router in their own cached file, preloads the Poppins files the first screen needs, and adds a `preconnect` to the API server when it is on another address.

Cards that show amounts use Tailwind container queries (`@container`). When a card is narrow, each amount goes on its own line instead of being cut off.

## Made for older users

Most people who use the portal are over 50 (see the main README). Keep new screens in line with this:

- **Size.** Normal text sizes, matching the Saad Jewellery software: `text-sm` (14px) for most text, `text-base` for names and titles in lists, `text-xs` (13px here, not 12px) for hints and small labels. Fields have 16px text on phones and tablets and 14px on a laptop. HeroUI's labels, inputs, buttons, tabs, menu items and dialog text are set in `index.css` (the `@layer components` block).
- **Fields.** HeroUI's field theme is overridden: a 2px dark border (`--field-border`), bronze while focused, red when invalid. Placeholders are lighter than typed text so an example is not mistaken for a value.
- **Buttons.** 48px tall on phones and tablets and 40px on a laptop (`size="sm"`: 40px and 36px; `size="lg"`: 48px and 44px). Write the action in words next to an icon; an icon-only button needs an `aria-label` and should be rare. Use `variant="outline"` for Cancel and other second choices: every button variant has a visible edge.
- **Forms.** Do not put a form in a narrow `max-w-*` column. Use the page width with a grid: `grid grid-cols-1 page-sm:grid-cols-2 page-lg:grid-cols-3`, and end the form with `<FormActions>` (Save first, then Cancel).
- **Messages.** Import `toast` from `src/lib/toast.js`, not from HeroUI, so messages stay long enough to read.

See the [main README](../README.md) for the full setup.

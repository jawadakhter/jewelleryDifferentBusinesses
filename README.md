# Business Portal

One portal for several businesses. The first module tracks properties bought together with partners.

The frontend and backend are two separate projects:

| Folder | Stack | Runs on |
| --- | --- | --- |
| [`backend/`](backend) | Laravel 12 (PHP 8.2+), Sanctum token auth, SQLite | http://localhost:8000 |
| [`frontend/`](frontend) | React 19 + Vite, HeroUI v3, Tailwind CSS 4, TanStack Query, framer-motion, Poppins font | http://localhost:5173 |

Live: https://businessportal.178-104-185-121.sslip.io (same server as the Saad Jewellery software). To release a new version, run `bash deploy/deploy.sh` from Git Bash; see [Putting it on a server](#putting-it-on-a-server).

## What works now

**Login**

- Responsive login page (email + password, show/hide password, error messages).
- Pages need a login. The login stays after a page refresh, and **Log out** deletes the token on the server.
- **My account**: change your password (current password, new one twice; every other logged-in phone or computer is logged out), your name, and the email you log in with (a new email needs the current password).

**Jointly bought properties**

- **Properties**: plots, houses and shops, each with its total price, location, size, purchase date and notes. You can filter the list by type and search it.
- **Partners**: add the people who bought a property together, with the total amount each one has to pay (**Total to pay** on the screen; **Change amount** in a partner's **More** menu changes it). **Divide equally** splits the price between them. A warning shows when these amounts add up to less or more than the price.
- **Payments**: record every payment a partner makes (amount, date, note). Each partner shows what they paid and what is left, plus a status: *Paid*, *Partly paid* or *Not paid*.
- **People**: name, phone, photo, CNIC number, and photos of the CNIC front and back. Only the name is required.
- **Sales**: record a sold property: one of ours (with or without partners), or **someone else's** that you only sold for them. Write down the buyer (name, phone, CNIC), the sale price and date, the **commission** you took (none, from the seller, from the buyer, or from both, with 1% and 2% buttons) and other costs. The form shows the result while you type. Each sale's page shows the **profit or loss**, your commission, and for each partner what they had paid, their profit or loss, what they **get back**, what was given back and what is still to give. Record the money the buyer pays (token money, then the rest) with **Add money received**, and the money handed back to each partner with **Give money**. A sold property shows **Sold** in the list and on its page, and a person's page shows their money back from sales.
- **Dashboard**: how many plots, houses and shops there are, the money collected and still due, who still has to pay the most, the latest payments, and the sales (sold for, profit or loss, commission, money still to give back).
- **Reports**: a **Properties report** (each property's price, money collected and still due, its status, and what it was sold for), a **People report** (what each person has to pay, has paid and still owes, over all their properties, and what they get back from sales), a **Sales report** (bought for, sold for, commission, profit or loss and money still to give, by period) and **Money in & out** (every payment from partners and buyers and every rupee given back, by date, with totals). Filter by type, period, sold or not, or by who still has to pay, search, and choose **Totals only** or a line for each partner / property. **Print** gives a clean landscape page with the date and filters at the top; **Download for Excel** saves a CSV file that Excel opens directly, with plain numbers that can be added up.
- A sidebar with the brand, the page links, who is signed in and a **Log out** button. On screens narrower than 1024px it slides in from the **Menu** button in the top bar.
- Works on phones: the slide-in menu, and dialogs that open as sheets from the bottom. Checked on screens from 320px phones to 1920px monitors. Nothing scrolls sideways, and amounts are never cut off: on narrow cards each amount gets its own line.

### Made for older users

The people who use the portal are mostly over 50, so being easy to see and use comes before looking light:

- Text is the normal size, the same as the Saad Jewellery software: 14px on a laptop, 16px in fields on a phone, and nothing smaller than 13px. Buttons are 48px tall on phones and tablets (easy to tap) and 40px on a laptop.
- Form fields have a 2px dark border. While you type, the field gets a thick bronze border; a field with a mistake turns red, with a message under it.
- Grey text is dark enough to read easily (7.5:1 contrast on white, where 7:1 is the strictest WCAG level).
- Forms use the whole width of the page: one field per row on a phone, two side by side on a tablet or a small laptop, three on a normal laptop or larger. **Save** comes first, then **Cancel**.
- Buttons say what they do in words ("Menu", "More", "Delete", "Show"), and every button has a visible edge. **Log out** is a plain button, not hidden in a menu.
- On a phone, the buttons of a form or dialog are full width, one above the other, with the main one on top. Filter tabs wrap onto two rows instead of hiding off the side of the screen.
- The chosen property type (plot, house or shop) gets a tick, so it does not depend on colour alone.
- Pop-up messages ("Payment added") stay for 8 seconds, error messages for 12.

### Speed

- Each page is its own file that downloads when it is first opened. Once you are signed in, the other pages download in the background while the app is idle, so moving between them is instant.
- The login screen loads only the login form. The header, menus and page animations of the signed-in pages are a separate file. It downloads, with the dashboard, as soon as you start typing your login, or right away when a login is already saved.
- Only the HeroUI styles the app uses are included (the list is in `frontend/src/index.css`), so the stylesheet is half the size.
- React and the router are in a separate file that the browser keeps cached between app updates.
- The browser connects to the API server while the app's files download, and remembers the server's CORS answer for 2 hours. Without that, every API call costs two trips to the server instead of one.
- The Poppins font comes with the app (no Google Fonts request), and the first screen preloads it.
- Before upload, the browser shrinks face photos to 640px and CNIC photos to 1600px (as WebP where it can). Lists download photos only when they scroll into view.
- A property or person page starts loading as soon as the pointer reaches its card.
- Backend: outside production, Laravel throws an error when a list loads related rows one by one (the "N+1" problem), so slow queries get caught early.

### How the money is counted

Amounts are whole rupees.

- **Share**: what a partner agreed to pay for a property.
- **Paid**: the total of that partner's payments. **Left** is share minus paid. If someone paid more than their share, they show **Extra paid** instead.
- **Still due** on a property is its price minus everything paid. This can differ from the total of what the partners have left: some of the price may not be given to any partner yet, or someone may have paid extra. The property page shows a warning or an "Extra paid" line when that happens.

When one of our properties is sold (`backend/app/Models/Sale.php` has the same rules):

- The buyer pays the sale price, plus the commission from the buyer.
- **Money for the owners** = sale price − commission from the seller's side − other costs (transfer fee, tax, another dealer).
- **Profit or loss** = money for the owners − what the property was bought for.
- Each partner owns the part of the property they agreed to pay for, so they get that part of the owners' money. **Gets back** = what they paid + their profit (or − their loss). A partner who did not pay all of their amount gets that much less; one who paid extra gets it back. Rupees left over by rounding go to the first partners.
- A part of the price that no partner took on is yours (**your own part**). A property with no partners is all yours.
- **Your earning** = the commission, plus the profit or loss of your own part. For someone else's property it is the commission minus your costs.

## Requirements

- PHP 8.2 or newer with the `pdo_sqlite` and `fileinfo` extensions, and Composer
- Node.js 20.19+ or 22.12+, and npm

## 1. Backend setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed     # creates database/database.sqlite, the tables and the demo user
php artisan serve              # http://localhost:8000
```

On Windows PowerShell, use `copy .env.example .env` instead of `cp`.
If `migrate` asks whether to create the SQLite database, answer **yes**.

**Already set up from the login-only version?** Run `php artisan migrate` to add the new tables.

**Sample data (optional):** `php artisan db:seed --class=DemoSeeder` adds 8 made-up people and a plot, a house and a shop with partners and payments. Run it only once, on a database you are only using to try the portal.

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

The live site does not use this password. The deploy script made its admin login (`admin@example.com`) with a random password, kept on the server in `/root/.businessportal-admin-pass`. Once it is changed on the **My account** page, that file is out of date.

Sample data to try the portal with (never on a site with real data): `php artisan db:seed --class=DemoSeeder` (8 people, 3 properties in Karachi) and `php artisan db:seed --class=DemoSalesSeeder` (3 sales: a plot of 5 partners sold at a profit, a shop with no partners sold at a loss, and someone else's house).

## Photos

- Photos are saved inside the project in `backend/storage/app/private/people/`. Git ignores this folder, so back it up together with `backend/database/database.sqlite`.
- The folder is not public. The API sends each photo as a signed link that stops working after 1–2 hours, and the app gets new links each time it loads the data.
- Accepted: JPG, PNG and WebP, up to 5 MB and 40 megapixels each. The browser shrinks big phone photos before uploading them.
- Every photo is saved as an optimised WebP file (`backend/app/Support/WebpImage.php`, PHP's GD extension with WebP): turned upright the way the phone held it, at most 640px (face photo) or 1600px (CNIC) on its longest side, quality 82, and without the camera's extra data such as the place it was taken.
- Deleting a person or replacing a photo deletes the old file.

## API

Every URL except `/api/login` needs the header `Authorization: Bearer <token>`.

| Method | URL | What it does |
| --- | --- | --- |
| POST | `/api/login` | Takes `email` and `password`, returns `{ token, user }`. Max 10 tries per minute. |
| GET | `/api/user` | The logged-in user. |
| PUT | `/api/user` | Change `name` and `email`. A new email needs `current_password`. |
| PUT | `/api/user/password` | Change the password: `current_password`, `password`, `password_confirmation` (at least 8 characters). Logs out every other token. Max 6 tries per minute. |
| POST | `/api/logout` | Deletes the current token. |
| GET | `/api/dashboard` | Counts per type, money totals, partners who still have to pay, latest payments. |
| GET | `/api/properties` | All properties, with partners and money totals. |
| POST | `/api/properties` | Create: `type` (`plot`, `house` or `shop`), `title`, `total_price`, and optional `location`, `size`, `purchase_date`, `notes`. |
| GET | `/api/properties/{id}` | One property, with partners, their people and payments. |
| PUT | `/api/properties/{id}` | Update a property (same fields as create). |
| DELETE | `/api/properties/{id}` | Delete a property with its partners and payments. People are kept. |
| POST | `/api/properties/{id}/partners` | Add a partner: `person_id`, `share_amount`. |
| POST | `/api/properties/{id}/split-equally` | Divide the price equally between the partners. |
| PUT | `/api/partners/{id}` | Change a partner's `share_amount`. |
| DELETE | `/api/partners/{id}` | Remove a partner and their payments. |
| POST | `/api/partners/{id}/payments` | Add a payment: `amount`, `paid_on`, optional `note`. |
| DELETE | `/api/payments/{id}` | Delete a payment. |
| GET | `/api/people` | All people, with how many properties they are in and what they paid. |
| POST | `/api/people` | Create (multipart form): `name`, and optional `phone`, `cnic`, `photo`, `cnic_front`, `cnic_back`. |
| GET | `/api/people/{id}` | One person, with their properties. |
| PUT | `/api/people/{id}` | Update. To send files, use POST with `_method=PUT`. Send `remove_photo=1`, `remove_cnic_front=1` or `remove_cnic_back=1` to delete a photo. |
| DELETE | `/api/people/{id}` | Delete a person. Refused while they are a partner in any property. |
| GET | `/api/sales` | All sales, newest first, each with its money worked out (`summary`, `partners`, `own_part`). |
| POST | `/api/sales` | Record a sale: `kind` (`own` with `property_id`, or `other` with `property_type`, `property_title`, `owner_name` and optional `property_location`, `property_size`, `owner_phone`, `owner_cnic`), `sold_on`, `sale_price`, `buyer_name`, optional `buyer_phone`, `buyer_cnic`, `seller_commission`, `buyer_commission`, `costs`, `notes`. A property can be sold once. |
| GET | `/api/sales/{id}` | One sale, also with the money received from the buyer (`receipts`) and given back (`payouts`). |
| PUT | `/api/sales/{id}` | Update a sale (same fields; the property cannot change). |
| DELETE | `/api/sales/{id}` | Delete a sale with its money in and out. The property stays. |
| POST | `/api/sales/{id}/receipts` | Money from the buyer: `amount`, `received_on`, optional `note`. Not more than the buyer still has to pay. |
| DELETE | `/api/sale-receipts/{id}` | Delete money received. |
| POST | `/api/sales/{id}/payouts` | Money given back: `property_partner_id`, `amount`, `paid_on`, optional `note`. Not more than the partner is still to get. |
| DELETE | `/api/sale-payouts/{id}` | Delete money given back. |
| GET | `/api/cashbook` | Every payment, money from buyers and money given back, newest first. |

A CNIC can be sent with or without dashes and is saved as `42101-1234567-1`. Each CNIC can belong to only one person.

The app's time zone is `Asia/Karachi` (`APP_TIMEZONE` in `.env` changes it).

CORS only allows the origin in `FRONTEND_URL` in `backend/.env` (default `http://localhost:5173`). Separate several origins with commas.

## Checks

```bash
cd backend
php artisan test               # API tests

cd ../frontend
npm run lint
npm run build
```

## Putting it on a server

### The live server

`bash deploy/deploy.sh` (from Git Bash, in the project folder) builds the frontend, uploads both parts and releases them on the server that also runs the Saad Jewellery software. It needs the SSH key `~/.ssh/pakros_deploy`.

- On the server: the code is in `/var/www/businessportal`, the data in the MySQL database `business_portal`, uploaded photos in `/var/www/businessportal/backend/storage/app/private`, and the nginx site in `/etc/nginx/sites-available/businessportal` (the script writes this file; change it in the script).
- Every release first saves a copy of the database in `/root/backups/businessportal/`. Uploaded photos are never touched by a release.
- The script only touches its own folder, database, nginx file and certificate: the other sites on the server are left alone. If nginx rejects the new site file, the old one is put back.
- The frontend build reads `frontend/.env.production`: the API is on the same address as the app (nginx sends `/api` and `/storage` to Laravel).
- The address is an sslip.io name, which reaches the server without any DNS setup. For a real one (say `portal.techfusion.pk`), add a DNS A record for it pointing at `178.104.185.121`, then run `DOMAIN=portal.techfusion.pk bash deploy/deploy.sh`. The script gets the SSL certificate and moves the site to that name.

### Any other server

```bash
cd backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan optimize           # caches config, routes, views and events; run again after each update

cd ../frontend
npm ci
npm run build                  # VITE_API_URL comes from .env.production ("/": API on the same address); then upload dist/
```

- In `backend/.env`, set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, and `FRONTEND_URL` (the address of the frontend).
- The web server must answer unknown paths under the frontend with `dist/index.html`, so pages like `/properties/3` work after a refresh.
- Files in `dist/assets/` have a hash in their names, so the server can tell browsers to cache them for a long time. Turn on gzip or Brotli compression, for the API's JSON answers too.
- Turn on PHP's OPcache (`zend_extension=opcache` in `php.ini`). Without it, PHP reads and compiles every Laravel file again on each request.

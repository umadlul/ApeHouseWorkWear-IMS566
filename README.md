# Ape House Workwear Co.

https://umadlul.github.io/ApeHouseWorkWear-IMS566/

A front-end e-commerce prototype for a Malaysian workwear brand: **heavy canvas jackets, work shirts,
work pants, selvedge denim and masculine accessories** (leather wallet, flip lighter, cigarette case,
smoking pipe).

The project was built for the **IMS566 Advanced Web Design Development and Content Management**
individual assignment. It has two interfaces:

* a **customer storefront** where visitors can browse freely but must sign in to build a basket or check out;
* an **admin console** with a sales dashboard, product catalogue, customer directory and order pipeline,
  all driven by dummy data and Chart.js visualisations.

There is **no backend and no database** — authentication is simulated with hardcoded credentials,
and basket/account state lives in `localStorage`.

---

## 1. Project title & description

**Ape House Workwear Co.** — "Built tough. Built to last."

Ape House sells durable, affordable workwear and everyday-carry goods for tradesmen. The site leans into
that identity with a black/oxblood-red palette, stamped-metal typography (Anton + Barlow Condensed),
heavy borders, offset-shadow buttons and campaign photography.

---

## 2. Features

### Storefront (`/index.html`)
* Full-bleed animated hero with campaign image and rotating "2 YR Stitch Warranty" stamp.
* Scrolling announcement ticker (pauses on hover).
* Category tiles, feature/value cards, animated statistic counters.
* "Heavy rotation" product grid with filters (All / Bestsellers / New in), quick-view modal with size
  selection, add-to-basket and wishlist.
* Verified-purchase field reports (the full brand story now lives on its own page).
* Sticky responsive navigation (collapses to a mobile menu), wishlist link, basket off-canvas drawer.
* Professional footer with **Login / Sign Up at the top-right of the footer**, shop links, help links and a
  newsletter form.

### Shop (`/shop.html`)
* 12 seeded products across 5 categories.
* Live search, category filter, price-ceiling slider, "on sale" and "in stock" refinements, 5 sort modes.
* Result counter and empty-state with filter reset.
* Size-guide modal with a measurement table (also reachable from every footer).

### Our story (`/story.html`)
* Standalone long-form brand page: origin, workshop, field testing, values, a 2019–2026 timeline,
  four campaign photographs and the brand counters.

### Contact (`/contact.html`)
* Dummy workshop details, opening hours and a contact form (demo only, nothing is sent).
* Embedded Google Map of the workshop location plus a **Get directions** button that opens the same
  pin in Google Maps.

### Help content
* Footer **Size guide**, **Shipping & returns** and **Stitch warranty** open real modal content on every
  storefront page; social icons link to Instagram, TikTok, Facebook and YouTube.

### Authentication (`/login.html`)
* Tabbed **Sign in** / **Create account** panels with inline validation.
* Clear error feedback for unknown usernames, wrong passwords, duplicate usernames/emails, short
  passwords, mismatched confirmation and unaccepted terms.
* Password visibility toggle, demo-credential hint with copy button, autofill helper.
* Admin credentials redirect to the console; customers return to the page they came from (`?next=`).

### Basket & checkout (`/cart.html`)
* Guest visitors can add nothing to the basket without signing in — they are redirected to login and
  brought back afterwards.
* Basket table with quantity controls, removal, promo code (`CREW10` = 10% off), shipping and SST summary.
* Delivery + payment form with HTML5 validation, order confirmation screen and order history write-back.

### Member account (`/account.html`)
* Greeting panel with avatar, membership date and admin shortcut when applicable.
* KPI cards (orders, spend, crew points, tier) computed from the member's orders.
* Chart.js line chart of the last six months of spending.
* Order-history table, editable profile card and wishlist grid.

### Admin console (`/admin/`)
Access-guarded: customers who reach `/admin/` see an "admin access required" panel instead of data.
* **Dashboard** — YTD revenue, orders, AOV and return-rate KPI cards with mini sparklines; combo
  bar/line chart of revenue and order volume; revenue-share doughnut by category; traffic-source bar
  chart; top-products table; latest orders; live activity feed; low-stock alerts.
* **Products** — catalogue KPI cards, stock-by-category bar chart, best-seller chart, filterable
  inventory table with stock meters, and an add/edit product modal (session-only).
* **Customers** — customer KPIs, new-sign-ups chart, loyalty-tier doughnut, searchable directory and a
  customer detail modal with recent orders.
* **Orders** — revenue/pending/delivered counters, order-status and payment-method doughnuts, status tabs,
  search, and an order-detail modal with line items and totals.

### Technical
* Bootstrap 5 grid, components (navbar collapse, offcanvas, modal, dropdown) and utilities.
* Custom CSS design system in `assets/css/style.css` + `assets/css/admin.css`.
* Responsive from 360px phones to wide desktops; reduced-motion support.
* Semantic landmarks, ARIA labels on icon buttons, `aria-live` feedback regions, focus-visible form states.
* Page titles, meta descriptions, theme colour and Open Graph tags on the storefront.

---

## 3. Test logins

| Role | Username | Password | Lands on |
| --- | --- | --- | --- |
| Customer | `user1` | `user123` | Member account dashboard |
| Administrator | `admin1` | `admin123` | Admin sales dashboard |

Sign-up also works: any new account is stored in `localStorage` and signs in automatically.

### Suggested walk-through
1. Open `index.html`, browse the home page, click a product card → quick view → **Add to basket**.
   You are redirected to `login.html` because you are a guest.
2. Sign in with **user1 / user123**. You land on the account dashboard; the header now shows your avatar.
3. Add products to the basket, open the basket drawer, then `cart.html`. Apply promo `CREW10`,
   complete the delivery form and place the order. The confirmation shows an order number and the order
   appears in **My Account → Order history**.
4. Sign out (footer → Sign out), then sign in as **admin1 / admin123** to reach the admin dashboard.
5. Visit Products, Customers and Orders. Try search/filters, the edit-product modal and the order detail
   modal. The dashboard charts and tables all read from `assets/js/data.js`.
6. Sign out and sign in as `user1`, then open `admin/index.html` directly to see the access-denied guard.

---

## 4. Frameworks & libraries

| Library | Version | Use |
| --- | --- | --- |
| Bootstrap | 5.3.3 (CDN) | Responsive grid, navbar, offcanvas, modals, dropdowns |
| Bootstrap Icons | 1.11.3 (CDN) | Iconography |
| Chart.js | 4.4.1 (CDN) | Dashboard, inventory, customer and order visualisations |
| Google Fonts | Anton, Barlow, Barlow Condensed, JetBrains Mono | Display, body and metadata typography |
| Vanilla JavaScript (ES5/ES6) | — | Routing, state, validation, cart, charts, rendering |

No build step, no npm dependencies, no backend.

---

## 5. File structure

```
ApeHouse/
├── index.html            # Storefront home
├── shop.html             # Product catalogue
├── story.html            # Our story (full brand page)
├── contact.html          # Contact us + map
├── login.html            # Authentication (sign in / sign up)
├── cart.html             # Basket + checkout
├── account.html          # Member dashboard
├── admin/
│   ├── index.html        # Sales dashboard
│   ├── products.html     # Product management
│   ├── users.html        # Customer directory
│   └── orders.html       # Order pipeline
├── assets/
│   ├── css/
│   │   ├── style.css     # Storefront design system
│   │   └── admin.css     # Admin console layout
│   ├── js/
│   │   ├── data.js       # Products, customers, orders, sales series (dummy data)
│   │   ├── app.js        # Header/footer, auth, cart, toasts, reveals, shared helpers
│   │   ├── auth.js       # Login / register validation
│   │   ├── shop.js       # Home, catalogue, checkout, account logic
│   │   └── admin.js      # Access guard, KPIs, charts, admin tables
│   └── img/              # Logo + product/campaign photography
├── serve.js              # Optional local static server (Bun)
└── README.md
```

---

## 6. Running locally

The pages reference `localStorage`, so serve them over HTTP rather than double-clicking the files.

With **Bun** (bundled with the Freebuff desktop app):

```bash
bun serve.js
# then open http://127.0.0.1:5173
```

With **Python**:

```bash
python -m http.server 5173 --bind 127.0.0.1
```

With **VS Code**: install "Live Server" and use *Open with Live Server* on `index.html`.

### Deploying to GitHub Pages
1. Push this folder to a GitHub repository.
2. *Settings → Pages → Source: Deploy from a branch → `main` / root*.
3. Submit `https://<username>.github.io/<repository>/` and the repository link.
   All asset paths are relative, so the site works from a project subpath.

---

## 7. Notes & limitations

* Authentication is a front-end simulation. Credentials and newly registered accounts are stored
  unencrypted in `localStorage`; never use this pattern in production.
* Product, customer, order and sales records are hardcoded demo data in `assets/js/data.js`; admin
  edits (add/edit product) last only for the current page session.
* Charts, tables and KPIs are computed from that same dataset so the dashboard stays internally
  consistent (e.g. revenue YTD is the sum of the monthly series).
* No card data is collected or transmitted — checkout is a UI demonstration.

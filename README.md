# FreshCart - Smart Grocery Delivery Web Application

A full-stack grocery delivery platform with real-time order tracking using a live map.

## Features

- 🛒 **Product Browsing** — Browse 22+ grocery products across 6 categories
- ✅ **Real-Time Stock** — See live stock availability before checkout
- 🛍️ **Smart Cart** — Add/remove items with quantity controls
- 💳 **Simulated Payment** — Demo checkout with order confirmation
- 📍 **Live Tracking** — Watch your delivery move in real-time on an interactive Leaflet.js map
- 👤 **User Auth** — Simple signup/login with session cookies
- 💬 **Customer Support** — Contact form with FAQ section

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18
- **Backend**: Next.js API Routes + Custom Server (Socket.IO)
- **Database**: SQLite (via sql.js)
- **Real-time**: Socket.IO
- **Map**: Leaflet.js + OpenStreetMap
- **Auth**: bcryptjs password hashes + HMAC-signed HTTP-only session cookies

## Environment Configuration

Create a `.env.local` file for local development and configure the same values in your hosting provider:

- `SESSION_SECRET`: A long, random secret used to sign authentication cookies. Required in production.
- `MANAGER_EMAIL` and `MANAGER_PASSWORD`: Optional first-run manager account provisioning. Use a unique password of at least 12 characters.
- `PARTNER_SIGNUP_CODE`: Optional invitation code required to register delivery-partner accounts. Without it, partner self-registration is disabled.

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The previous predictable demo manager credentials have been removed. Existing sessions signed with the old unsigned user-ID cookie are invalidated; users must sign in again.

**Remaining security work:** Socket.IO delivery-tracking rooms and chat events still need signed-session and per-order ownership checks. Do not use realtime tracking with real customer/order data until that work and runtime tests are complete.

## Getting Started

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Deploy to Render.com

1. Push this code to a GitHub repository
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Settings:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node
5. Deploy!

The `render.yaml` file is included for automatic configuration.

## Project Structure

```
├── server.js              # Custom server with Socket.IO
├── lib/db.ts              # SQLite database layer
├── lib/socket.ts          # Socket.IO client
├── context/               # React contexts (Auth, Cart)
├── components/            # Shared components
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── ProductCard.tsx
│   ├── OrderStatusBar.tsx
│   └── Map.tsx            # Leaflet map component
├── app/
│   ├── page.tsx           # Home/landing page
│   ├── login/             # Login page
│   ├── signup/            # Signup page
│   ├── products/          # Product browsing
│   ├── cart/              # Shopping cart
│   ├── checkout/          # Checkout & payment
│   ├── orders/            # Order history
│   ├── tracking/[id]/     # Live delivery tracking
│   ├── support/           # Customer support
│   └── api/               # API routes
└── render.yaml            # Render.com config
```

## Demo Login & Roles

FreshCart v2 does not ship with a fixed public demo username/password.

- **Customer:** Create an account using the Sign Up page, then log in normally.
- **Manager:** Provision the first manager account using the server-side `MANAGER_EMAIL` and `MANAGER_PASSWORD` environment variables. Use a unique password of at least 12 characters. Do not publish these values in this README or expose them through a `NEXT_PUBLIC_*` variable.
- **Delivery partner:** Partner registration requires the server-side `PARTNER_SIGNUP_CODE`. Set this value privately, then use it during partner registration. Do not publish the invitation code.

The predictable historical manager seed has been removed from the database initialization code. Existing local databases should be checked for old demo manager records before use. Use fictional customer data and test orders only.


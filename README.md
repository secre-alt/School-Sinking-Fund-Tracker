<p align="center">
  <img src="./public/icons/S-512x512.png" alt="School Sinking Fund Tracker" width="96">
</p>

<h1 align="center">School Sinking Fund Tracker</h1>

<p align="center">
  A responsive tool for recording classroom contributions, monitoring fund balances, and tracking expenses.
</p>

## Overview

The School Sinking Fund Tracker helps classroom treasurers manage contributions and expenses. Use it in local-only mode, or configure Supabase for automatic cloud backups that can be restored on another device with a classroom QR code. Cloud access does not require user accounts.

## Features

- **Dashboard:** Review cash on hand, collection progress, recent activity, and fund balances.
- **Contributions:** Add individual or batch payments, search and filter records, and review student histories.
- **Class lists:** Track payment status by classroom, category, and target.
- **Funds and expenses:** Organize activity by category and record spending against fund balances.
- **Reports and exports:** Prepare printable reports and export CSV or JSON backups.
- **Automatic cloud backup:** Sync a classroom ledger with Supabase and restore access by scanning its QR code.
- **Responsive interface:** Use the app on desktop, tablet, or mobile.
- **Local-only mode:** Run without Supabase; records stay in the current browser.

## Technology

- Vue 3 and JavaScript
- Vite
- Tailwind CSS
- Supabase and PostgreSQL for optional cloud storage
- Progressive Web App support

## Getting started

### Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm

### Install and run

```bash
git clone https://github.com/secre-alt/School-Sinking-Fund-Tracker.git
cd School-Sinking-Fund-Tracker
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

Without Supabase configuration, the app uses local browser storage.

## Enable Supabase cloud backup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/access-code.sql`](./supabase/access-code.sql). This creates the private vault table and restricted database functions. It leaves any existing `fund_data` table unchanged. Run the updated script again if the vault table already exists but the app cannot create a classroom code.
3. Copy [`.env.example`](./.env.example) to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using your project URL and publishable or legacy anon key. Never put a Supabase secret or `service_role` key in frontend code.
4. Restart the development server or rebuild the app. In production, set the same two variables in your hosting provider's environment settings before deploying.
5. In the app, select **Generate a classroom code**. The app creates a unique random code and stores only its hash in Supabase. You can import records already saved in that browser during setup.
6. Open **Settings → Private cloud access** and save the recovery QR to the treasurer's phone. To restore access after clearing browser storage or switching devices, scan that QR with the device camera.

The app also accepts a classroom's access code directly. Each classroom has its own ledger, and changes sync automatically. Use **Settings → Refresh from cloud** to load changes made on another device. Revision checks detect conflicting edits instead of silently overwriting them.

### Access and data safety

- The QR code is a **bearer credential**: anyone who obtains it can read and edit that classroom's records. Share and store it securely.
- The database stores a hash of the access code, not the code itself. The QR contains the key needed to recover access.
- If the QR is lost, a trusted browser that remembers the access code can generate a replacement. If all copies of the code are lost, the cloud ledger cannot be recovered through this app. Keep the QR in a secure place and continue to download occasional JSON backups.
- If a code is exposed, an administrator can use [`supabase/rotate-access-code.sql`](./supabase/rotate-access-code.sql) to replace it.
- Classroom creation is available to anonymous users. Monitor Supabase usage and configure abuse protections for public deployments.
- Existing browser-only records can be imported when creating a classroom. Records from a previous account-based cloud setup are not migrated automatically; export them first, then restore the JSON backup in the new ledger.

## Development and tests

Run the unit tests:

```bash
npm test
```

Run the mocked cloud-vault checks:

```bash
npm run test:vault
```

Run the production browser, responsive-layout, and accessibility checks:

```bash
npx playwright install chromium
npm run test:browser
```

If Chromium is already installed elsewhere, set `CHROMIUM_PATH` to its executable before running the browser tests. The suites use test data and do not access production records.

## Deployment

Netlify is configured to run `npm run build` and publish the `dist` directory. Add the Supabase URL and publishable/anon key to the site's environment variables to enable cloud backup. Without those variables, the deployed app remains in local-only mode.

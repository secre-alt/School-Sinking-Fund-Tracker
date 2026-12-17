<p align="center">
  <img src="./public/icons/S-512x512.png" alt="School Sinking Fund Tracker Logo" width="120" height="120">
</p>

<h1 align="center">🏫 School Sinking Fund Tracker</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Vue.js-3.3.4-green?logo=vuedotjs">
  <img src="https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwindcss">
  <img src="https://img.shields.io/badge/License-MIT-blue">
</p>

<p align="center">
  A web application for managing and tracking student sinking fund contributions in educational institutions.
</p>

## 📋 Overview  
The **School Sinking Fund Tracker** is a responsive Vue 3 application for managing student contributions and fund expenses. It works locally in a browser by default, with optional private cloud sync through Supabase.

---

## ✨ Features  

### 🎯 Core Functionality  
- **Student Contribution Management** – Add, edit, and track individual student contributions  
- **Real-time Balance Tracking** – Automatically monitor running balances per student  
- **Fund Category Organization** – Categorize contributions (e.g., *Building Maintenance, Equipment, School Events, Scholarships*)  
- **Search & Filter** – Quickly find students and filter by categories  
- **Category Breakdown** – Money left in each category  
- **Class List and Batch Entry** – Record one payment for many students  
- **Payment Status** – Set a target per category and see who has not paid  
- **Expenses and Report** – Track spending and print a fund summary  
- **Backup** – Download and restore records, or export CSV  

---

### 📊 Dashboard & Reporting  
- **Fund Summary** – Overview of total contributions, student count, and categories  
- **Student Balances** – Quick view of all student balances  
- **Contribution History** – Detailed transaction history per student  
- **Export Capabilities** – Print student contribution records  

---

### 🎨 User Experience  
- **Responsive Design** – Optimized for desktop, tablet, and mobile  
- **Intuitive Interface** – Clean and modern design powered by Tailwind CSS  
- **Interactive Modals** – Smooth add/edit contribution forms  
- **Smart Pagination** – Adjustable entries per page  
- **Row Actions** – Add, edit or delete directly from each record  

---

## 🛠 Technology Stack  

<p align="center">
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/vuejs/vuejs-original-wordmark.svg" alt="Vue.js" width="80" height="80"/>
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/tailwindcss/tailwindcss-plain.svg" alt="Tailwind CSS" width="80" height="80"/>
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/javascript/javascript-original.svg" alt="JavaScript" width="80" height="80"/>
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/chartjs/chartjs-original.svg" alt="Chart.js" width="80" height="80"/>
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/html5/html5-original.svg" alt="HTML5" width="80" height="80"/>
  <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/css3/css3-original.svg" alt="CSS3" width="80" height="80"/>
</p>

---

## 🚀 Quick Start  

### Installation  
```bash
# Clone the repository
git clone https://github.com/secre-alt/School-Sinking-Fund-Tracker
cd School-Sinking-Fund-Tracker

# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

### Optional Supabase cloud database

Supabase adds email/password sign-in and syncs each account's records across that account's devices. Each account can access only its own records through row-level security. Multiple staff accounts do not share data.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project's API settings. Never use a `service_role` key in this app.
4. Restart the Vite server, create an account, and choose whether to import the records already saved in this browser.
5. For Netlify, set the same two variables in the site's environment settings and redeploy.

The database stores each account's app data as one JSON document. Changes sync automatically from the active device; use **Settings → Database account → Refresh from cloud** on another device to load the latest version. Revision checks detect simultaneous edits instead of silently overwriting one device with another. Keep using the built-in backups.

### Regression and accessibility checks

Use a Node version supported by package.json. Install Chromium once for Playwright or set
`CHROMIUM_PATH` to an existing Chromium executable.

```bash
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

The browser suite builds the production app, starts a local preview server and uses sample
records in a temporary browser profile. It checks all six screens at 320, 768 and 1280 pixels
in light and dark mode, scans dialogs with axe-core, exercises keyboard navigation and verifies
offline payment entry, undo and backup restoration. These checks do not access your own records.

For device testing, open the production build over HTTPS, install the app, switch off the
network and reopen it. Use sample records to check that a payment survives a restart.
Verify keyboard focus, screen reader announcements, the phone keyboard and the print dialog
on the devices your organization uses.

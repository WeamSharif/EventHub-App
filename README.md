# EventHub

Full-stack event discovery, booking, and organiser management web application built with Node.js, Express, SQLite, and vanilla HTML/CSS/JavaScript.

## Features

- **Express & SQLite Backend:** Persistent data storage via SQLite (`database.js`) with Express API routes (`server.js`) and salted password hashing (`scryptSync`).
- **Multi-Ticket Bookings & Capacity Control:** Book 1–4 tickets with server-side seat-capacity checks, booking cancellation, and `.ics` calendar downloads.
- **Organiser Tools & CSV Export:** Create, edit, and delete events, inspect attendee rosters, and export rosters as `.csv` files formatted for spreadsheets.
- **Interactive Venue Map & Directions:** Preview event venues with Leaflet.js and OpenStreetMap/Nominatim geocoding, plus a Google Maps directions link and offline fallback.
- **Automated Smoke Tests:** Built-in `node:test` suite (`test-api.js`) using `fetch` to smoke-test key API routes.

## Project Structure

- `server.js` — Express server and REST API endpoints
- `database.js` — SQLite schema and database helpers
- `index.html` — Frontend markup and modals
- `app.js` — Client-side state, booking/organiser flows, CSV export, and venue map
- `test-api.js` — Automated API smoke tests (`node:test`)

## Setup & Installation

1. Install dependencies:
   ```bash
   npm install

   Start the server:

   node server.js

   or open this in your browser:

   http://localhost:3000

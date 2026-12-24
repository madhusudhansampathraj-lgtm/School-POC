# CampusOS · School ERP

## Local PostgreSQL without Docker

The default server uses PGlite, an embedded PostgreSQL engine. Its persistent files live in `database/pgdata`. The first start creates the tables and inserts demo records automatically. No separate PostgreSQL service is required.

From PowerShell in this folder, run

```powershell
npm.cmd install
npm.cmd start
```

Open http://localhost:3000. Stop the server with Ctrl+C. Start only one server against this data directory at a time. The Team theme selector and attendance controls use the local database. Students, admissions and invoices can also be added through their forms. Other modules still use browser storage.

PGlite runs inside the Node process and does not provide a PostgreSQL TCP service for pgAdmin. To use a separately installed PostgreSQL server, initialize it with `database/init.sql` and set `DATABASE_URL` before starting the app.

A responsive, browser-based School ERP prototype shaped by the supplied CBSE/ICSE functional requirements specification.

## Run it

Open `index.html` in a current desktop or mobile browser. No package install or build step is required. Google Fonts are used when a network connection is available; the app otherwise falls back to system sans-serif fonts.

## Included workflows

- School dashboard with enrolment, attendance, fee and admission snapshots.
- Admissions, student and staff directories; academic curriculum; timetable; attendance; exams and assignments.
- Fee ledger, library catalogue, transport routes, notices, events, inventory, service requests and documents.
- Reports, user/access overview, integration status, school setup, and parent/student portal previews.
- Add records through module forms, filter/search tables, export module rows to CSV, and approve admission applications from their table action.
- Role selector for Administrator, Teacher, Parent, Accountant, Library Staff and Transport Staff views.

## Data and scope

The app starts with illustrative Riverdale Public School demo records. Changes are stored in this browser's local storage and can be cleared from browser site data. This prototype does not connect to a server, payment provider, Zoho services, SMS, GPS, biometric devices, or real student accounts. Its role views demonstrate navigation and sample portal content; they are not authentication or production row-level security. Production deployment needs the policy, privacy, licensing, integration, and hosting decisions listed in the SOW.

## Simulated live activity

The dashboard now shows a live clock, supports manual refresh and pause, and adds a simulated school event every 18 seconds to the activity feed. These are demo events only; no real-time school system or external service is connected.

## PostgreSQL and team themes

Run `docker compose up` from this folder, then open http://localhost:3000. Compose initializes the campusos database using database/init.sql. The team selector loads colors from PostgreSQL; choose Manage teams to edit or add teams. Team changes are sent to other open browser sessions through server-sent events. Existing file mode remains a local demo. The API currently persists team changes and exposes attendance updates; other module forms still use browser storage. This local POC has no login and should not be exposed publicly.

For an existing PostgreSQL instance, initialize database/init.sql, set DATABASE_URL, run npm install and npm start.

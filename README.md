# Gym Booking System

| Course information | Details |
|---|---|
| Lecture | Thursday, 16:00–19:00 |
| Group | Gym Booking System (IS 16–19 section) |
| Team | 5 |
| Project | Gym Booking System |

| Student ID | GitHub username | My contribution |
|---|---|---|
| 24B031704 | Galymzhomart | Requirements, client registration, seven-day trial and integration |
| 24B031807 | zinatovruslan | Architecture, security, membership freeze and admin panel |
| 24B032094 | Shokxn | Database and remaining membership days and visits |
| 24B031582 | abdissamet | Client profile, trainer search and localization |
| 24B031046 | temirlan-islam | Integration QA, retesting and fixes |

## What the system does

Gym members register, enroll in authenticator-based 2FA, and book individual training sessions. They can cancel bookings, view their membership balance and freeze eligible memberships. Reception staff record attendance and handle trainer-absence claims. The browser interface uses an Express API backed by PostgreSQL.

| Demo component | Status | What to show |
|---|---|---|
| 5+ functions | Implemented | Registration and trial, 2FA, booking and cancellation, password reset, membership freeze, remaining visits and days |
| Multilingual interface | Implemented | Switch between Kazakh, Russian and English |
| Search | Implemented | Filter sessions by trainer |
| Admin panel | Implemented | Role Admin: create, read, update, delete trainers and sessions ([details](docs/ADMIN_Ruslan.md)). Reception records attendance and reviews trainer-absence claims |

## Run the Week 14 build locally

1. Clone the repository and use `main`. Install Node.js 20+ and PostgreSQL 17.
2. Obtain the Week 13 demo backup `gym_booking_week13_ready_SAFE.backup` from the team and restore it into an empty local PostgreSQL database. Create the local `gym_app` role if needed by the backup.
3. Apply these SQL files from [database/migrations](database/migrations) in order as the local database administrator.
   1. `06_client_registration.sql`
   2. `06_membership_freeze.sql`
   3. `permissions_membership_freeze.sql`
   4. `07_membership_visits.sql`
   5. `permissions_membership_visits.sql`
   6. `08_week14_integration_fixes.sql`
   7. `09_admin_panel.sql`, then `permissions_admin_panel.sql` and `database/seeds/demo_admin.sql`
4. Copy `.env.example` to `.env`, enter local database settings and a unique session secret, and use `MAIL_MODE=outbox` for local password-reset testing. Keep `.env` private.
5. Run `npm ci` and `npm start`, then open <http://localhost:3000>. If demo session dates have expired, review and run [prepare_demo_snapshot.sql](database/seeds/prepare_demo_snapshot.sql) on the local demo database.

## Project material

- [Aim, objectives, competitor analysis and SWOT](docs/project_analysis.md)
- [Use-case diagram](docs/use-case.png)
- [ER diagram](docs/er-diagram.png)
- [Architecture](docs/architecture.png)
- [Application server](server.js), [browser interface](public/) and [demo seed scripts](database/seeds/)
- [AI usage](AI_USAGE.md)
- [Week 14 integration and QA fix](https://github.com/Galymzhomart/Gym-Booking/pull/6)

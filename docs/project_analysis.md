# Gym Booking System — Team 5

## Problem and users

Gym members need to find eligible personal-training slots and manage their bookings without scheduling conflicts. Reception staff need one record of reservations, attendance and trainer-absence claims. Membership expiry, freezes and visit counts must agree with the booking rules.

## Aim

Provide a web application that lets members book eligible personal training and lets reception manage attendance and trainer-absence cases.

## Objectives

- Register a member with email and TOTP and issue a seven-calendar-day trial.
- Show future sessions and find sessions by trainer name.
- Enforce membership, freeze, occupancy and time-overlap rules during booking.
- Display membership expiry and remaining visits, and apply a valid freeze once.
- Provide Kazakh, Russian and English screens and reception controls for attendance and claims.

## Competitor analysis

- [Mindbody](https://support.mindbodyonline.com/s/article/215843278-Client-Schedule-Screen-overview?language=en_US) supports scheduling, rescheduling and waitlists. Some staff-screen tools depend on the selected package.
- [TeamUp](https://goteamup.com/pricing) offers online booking, memberships, appointments, payments and reporting through a commercial subscription.
- Gym Booking System focuses on one-to-one booking, trial membership and trainer-absence replacement in a locally hosted, three-language academic build.

## SWOT

- **Strengths** — Role-based workflows, TOTP, database-backed booking rules, three languages and verified integrated retest.
- **Weaknesses** — Manual PostgreSQL restore and demo enrollment. No hosted demo and no commercial payment workflow in scope.
- **Opportunities** — Automated local setup, CI with a test database and easier demo-data refresh.
- **Threats** — Stale demo dates, inconsistent restore permissions, misconfigured mail transport and merge regressions.

## Diagrams

- [Use-case diagram](use-case.png)
- [ER diagram](er-diagram.png)
- [Architecture](architecture.png)

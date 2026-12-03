# Team AI usage

## Shokan · membership expiry and remaining visits

## Что было предложено с помощью ИИ
- Структура миграции `database/migrations/07_membership_visits.sql` (добавление полей `membership_start` и `visit_limit` в `members`, безопасное заполнение существующих записей, функция `app_membership_summary`).
- Отдельный роутер `membership_summary_routes.js` с эндпоинтом `GET /api/membership/summary` и форматом JSON-ответа для фронтенда (Ернур).
- Набор SQL-проверок `database/tests/verify_membership_visits.sql` и права доступа `database/migrations/permissions_membership_visits.sql`.

## Что проверено и адаптировано вручную
- Проверена совместимость с заморозкой Руслана (`06_membership_freeze.sql` и `membership_freezes`): расчёт оставшихся дней идёт от сдвинутого `members.membership_expiry` без повторного прибавления `frozen_days`.
- Проверено, что в `visits_used` учитываются только подтверждённые ресепшеном посещения (`status = 'Attended'`) начиная с `membership_start` (отмена, `No-show`, `Trainer-absent` и будущие `Confirmed` не списываются).
- Проверено, что `validate_booking`, `app_membership_freeze`, `app_claim_*`, `/api/progress` и переводы `kk/ru/en` не затронуты.

## Galymzhomart · registration and integration

ChatGPT helped draft registration changes, troubleshoot integration and assemble the project documentation. Galymzhomart checked registration, authenticator login and password reset through the local outbox. Temirlan checked the fixes in the integrated build.

## Temirlan · QA and integration

An AI coding assistant helped run and organize browser, API and SQL checks. Temirlan documented the initial integration failures, applied the fix patch and recorded the retest against commit `1d4b269` on PostgreSQL 17.4. The retest reported results for registration, 2FA, password reset, freeze, membership balance and profile/search flows.

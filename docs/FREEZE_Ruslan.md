# Заморозка абонемента (Руслан)

Миграция: `database/migrations/06_membership_freeze.sql`. Права: `database/migrations/permissions_membership_freeze.sql`.

## Что сделано

| Правило | Где проверяется |
|---|---|
| 1. Замораживается только действующий абонемент (`Active`, срок не закончился) | функция `app_membership_freeze`: `not_active`, `expired` |
| 2. Конец не раньше начала, обе даты входят в период, прошедшие даты нельзя, период не выходит за дату окончания абонемента | та же функция: `bad_range`, `in_past`, `beyond_expiry` |
| 3. Активная бронь в периоде: отказ, бронь не отменяется | `has_bookings` + список в `conflicts` |
| 4. После подтверждения нельзя записаться на тренировку, дата которой в периоде | триггер `validate_booking` (также замена по обращению о неявке), `/api/sessions` отдаёт `slot_status = frozen`, поиск ближайшей тренировки пропускает такие даты |
| 5. Продление один раз | строка в `membership_freezes` и сдвиг `members.membership_expiry` в одной транзакции под блокировкой строки клиента; повтор → `exists`; пересечение → `overlap`; страховка: `EXCLUDE` по диапазону дат |
| 6. После периода обычные правила | отдельной логики нет |

Принятое решение: пересекающийся период отклоняется целиком (`overlap`), а не продлевается на «новые» дни.
Период должен заканчиваться не позже текущей даты окончания абонемента, иначе можно «заморозить» дни после окончания и получить их бесплатно.
Отмены заморозки нет: в задании её нет, а Шокан считает остаток по сохранённой дате.
Даты считаются по Asia/Almaty. Пример: абонемент до 20 декабря, заморозка 10–12 декабря = 3 дня, новая дата окончания 23 декабря, число посещений не меняется.

## API (только роль Member)

| Метод | Путь | Ответ |
|---|---|---|
| GET | `/api/membership` | `{ membership:{status,expiry,today,state}, freeze:{...phase}|null, freezes:[...] }`. `state`: `active`, `frozen`, `expired`, `inactive` |
| POST | `/api/membership/freeze/preview` | `{startDate,endDate}` (`YYYY-MM-DD`) → 200 `FREEZE_PREVIEW`, ничего не сохраняет |
| POST | `/api/membership/freeze` | то же → 201 `FREEZE_OK` |

`freeze = { freezeId, startDate, endDate, days, oldExpiry, newExpiry }`. Ошибки (поле `code`): `FREEZE_BAD_RANGE` 400, `FREEZE_IN_PAST` 400, `FREEZE_BEYOND_EXPIRY` 400, `FREEZE_NOT_ACTIVE` 409, `FREEZE_EXPIRED` 409, `FREEZE_EXISTS` 409, `FREEZE_OVERLAP` 409, `FREEZE_HAS_BOOKINGS` 409 (+ `conflicts`), `FREEZE_NOT_FOUND` 404. Бронь на замороженную дату: 400, текст «В эту дату абонемент заморожен».

Пример ответа `GET /api/membership` после заморозки 10–12 декабря (для Ернура и Шокана):
```json
{ "membership": { "status": "Active", "expiry": "2026-12-23", "today": "2026-12-01", "state": "active" },
  "freeze": { "freezeId": "1", "startDate": "2026-12-10", "endDate": "2026-12-12", "days": 3,
              "oldExpiry": "2026-12-20", "newExpiry": "2026-12-23", "phase": "upcoming" } }
```

## Стыковка с командой

- **Шокан.** Остаток считай от `members.membership_expiry`: заморозка уже сдвинула эту дату. Данные заморозок: таблица `membership_freezes` (`start_date`, `end_date`, `frozen_days`, `old_expiry`, `new_expiry`) и поле `freeze` в `/api/membership`. Второй раз дни не прибавляй. Лимит посещений в этой миграции не тронут.
- **Ернур.** Блок абонемента и форма заморозки сделаны отдельным узлом `#membership-panel` в `index.html` и функциями `loadMembership`/`renderMembership` в `app.js` (над «Прогрессом за неделю»). Его можно перенести в профиль целиком: данные берутся из `GET /api/membership`. Ключи перевода — `membership*`, `freeze*`, `statusFrozen`, `frozenReason` (kk, ru, en). Казахские тексты черновые.
- **Галымжомарт.** Для регистрации нового клиента можно создать `members` со статусом, отличным от `Active`: блок покажет «Нет активного абонемента» без кнопки заморозки.

## Порядок запуска

От `postgres`, после `05_trainer_absence.sql`:
1. `database/migrations/06_membership_freeze.sql`
2. `database/migrations/permissions_membership_freeze.sql` (после каждого запуска `permissions.sql` выполнять снова)
3. по желанию `database/seeds/demo_membership_freeze.sql`
4. проверка: `database/tests/verify_freeze.sql`, все строки `ok = true` (29 проверок, всё откатывается)
5. перезапуск `npm start`

Автотест через API (на тестовой копии): `ADMIN_DATABASE_URL=... GYM_APP_PASSWORD=... npm run test:freeze` (47 проверок, свои фикстуры `M-FZT*`, `fzt_*`, удаляются в конце).

## Показ

Войти как клиент → «Мой абонемент» → «Заморозить» → выбрать три дня → подтвердить → новая дата окончания → открыть «Свободные занятия»: занятия в эти дни «Абонемент заморожен» → попытка записи через API/повторная заморозка → понятный отказ.

## Результат проверки (локально, PostgreSQL 16)

`verify_freeze.sql`: 29/29. `freeze_e2e.js`: 47/47. Интерфейс проверен в Chromium (1100 px и 390 px, ru/kk). На PostgreSQL 17 и на реальной командной копии базы миграция не запускалась.

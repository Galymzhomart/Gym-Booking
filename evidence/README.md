# Evidence

The following screenshots must be captured from the running integrated application (not mocked):
- `language_kk.png`
- `language_ru.png`
- `language_en.png`
- `session_free.png`
- `session_occupied.png`

Also capture a successful booking and refresh persistence if possible. Do not include passwords, cookies, or `.env` contents.

Current status: real browser screenshots and PostgreSQL-backed interaction evidence are **Not run**. The source-level changes are described in `YERNUR_HANDOFF.md`.

## Ruslan (02_Ruslan_App)
Автоматические прогоны на PostgreSQL 17.12 (логи лежат здесь): `e2e_trainer_absence_run.txt` (43 проверки), `e2e_password_reset_run.txt` (36), `smtp_two_accounts_run.txt` (20, письмо отправлено по SMTP на два разных ящика). `sample_reset_email_ru.html` — пример письма (ссылка-образец недействительна).
Скриншоты из реального браузера и Gmail лежат в `screenshots/`:
1. `01_...` клиент ayan: «Обращение отправлено».
2. `02_...` ресепшен: вкладка «Обращения» с обращением на рассмотрение.
3. `03_...` статус «Неявка тренера» и кнопка «Выбрать тренировку на замену».
4. `04_...` выбор замены (жёлтая полоса, кнопки «Выбрать на замену»).
5. `05_...` замена забронирована: «Замена: бронь B-2012».
6. `06_...` письмо восстановления пароля (кнопка, ссылка, срок действия). Ссылка на скриншоте уже использована и просрочена.
7. `07_...` повторное открытие той же ссылки: «Эта ссылка уже использована».
8. `08_...` двухфакторная проверка при входе.
Дополнительно: `ui_reset_flow_jsdom_run.txt` (6 проверок интерфейса сброса пароля).
Не сделано и не заявляется: скриншот письма в приложении Gmail на телефоне и письма для reception1.

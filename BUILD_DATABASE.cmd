@echo off
setlocal
cd /d "%~dp0"
set "PATH=%ProgramFiles%\PostgreSQL\17\bin;%PATH%"
set "PGUSER=postgres"
set "PGHOST=localhost"
if not defined PGPORT set "PGPORT=5432"
set "targetdb=gym_booking_week13_ready"
where pg_restore >nul 2>&1 || goto failed
createdb "%targetdb%" || goto failed
pg_restore --exit-on-error --single-transaction --no-owner -d "%targetdb%" "database\backup\gym_booking_week12_local.backup" || goto failed
for %%F in (database\migrations\05_trainer_absence.sql database\migrations\permissions_trainer_absence.sql database\migrations\fix_password_reset_public_permissions.sql database\seeds\week13_galymzhomart.sql database\tests\week13_check.sql database\tests\verify_password_reset.sql) do (
 psql -X -v ON_ERROR_STOP=1 -d "%targetdb%" -f "%%F" || goto failed
)
pg_dump -Fc -f "database\backup\week13_ready.partial" "%targetdb%" || goto failed
move /Y "database\backup\week13_ready.partial" "database\backup\gym_booking_week13_ready.backup" >nul || goto failed
echo READY: database\backup\gym_booking_week13_ready.backup
pause
exit /b 0
:failed
echo STOPPED. See the error above. Existing databases have not been dropped.
pause
exit /b 1

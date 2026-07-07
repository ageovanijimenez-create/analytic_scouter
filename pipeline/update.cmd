@echo off
rem Actualizacion automatica de datos de Analytic Scouter (martes y viernes).
set PY=%~dp0.venv\Scripts\python.exe
set LOG=%~dp0..\data\update.log

echo === Actualizacion %date% %time% === >> "%LOG%"
"%PY%" "%~dp0scrape.py" --leagues ALL --seasons AUTO >> "%LOG%" 2>&1
"%PY%" "%~dp0scrape.py" --leagues USA-MLS --seasons AUTO >> "%LOG%" 2>&1
if exist "%~dp0teams.py" "%PY%" "%~dp0teams.py" --seasons AUTO >> "%LOG%" 2>&1
rem Sube los datos a Postgres (solo si DATABASE_URL esta definida en el entorno)
"%PY%" "%~dp0push_to_postgres.py" >> "%LOG%" 2>&1
echo === Fin %date% %time% === >> "%LOG%"

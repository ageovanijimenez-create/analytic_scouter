# Despliegue en Railway

Arquitectura: **el scraper corre en tu PC** (evita bloqueos de IP) y sube los
datos a un **Postgres en Railway**; la **web se hostea en Railway** y lee de ese
Postgres. La web está online 24/7 para cualquiera de internet, protegida con
contraseña. Los datos se refrescan martes y viernes cuando tu PC ejecuta la tarea.

```
Tu PC (scraper) ──push──► Postgres (Railway) ◄──lee── Web (Railway) ◄── usuarios
```

---

## 1. Crear el proyecto y la base de datos en Railway

1. Crea una cuenta en https://railway.app y un **New Project**.
2. Dentro del proyecto: **New → Database → Add PostgreSQL**.
3. Abre el servicio Postgres → pestaña **Variables** → copia `DATABASE_URL`
   (la **pública**, que empieza por `postgresql://...@...proxy.rlwy.net:PUERTO/railway`).
   La necesitarás para el scraper de tu PC.

## 2. Migrar los datos que ya tienes (una sola vez)

En tu PC, con la `DATABASE_URL` pública de Railway:

```powershell
$env:DATABASE_URL = "postgresql://postgres:XXXX@XXXX.proxy.rlwy.net:12345/railway"
pipeline\.venv\Scripts\python.exe pipeline\push_to_postgres.py
```

Debe decir "player_season: ~48000 filas escritas". (Sube la base de datos local
que ya está scrapeada; no re-scrapea nada.)

## 3. Desplegar la web

1. Sube el proyecto a GitHub (o usa `railway up` con la CLI).
2. En Railway: **New → GitHub Repo** → elige el repo.
3. En el servicio de la web → **Settings → Root Directory** = `web`.
   (Railway detecta el `Dockerfile` de `web/` automáticamente.)
4. En **Variables** del servicio web añade:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (referencia al Postgres del proyecto; usa la interna, sin SSL)
   - `APP_PASSWORD` = la contraseña de acceso que quieras
   - `APP_SECRET` = una cadena larga aleatoria (para firmar la cookie)
5. Deploy. Cuando termine, **Settings → Networking → Generate Domain** para
   obtener la URL pública (`https://algo.up.railway.app`).

> Si conectas el scraper con la URL **pública** de Postgres, añade también
> `PGSSL=require` en las variables de la web solo si usas la URL pública ahí;
> con la referencia interna `${{Postgres.DATABASE_URL}}` no hace falta SSL.

## 4. Configurar el scraper local para que suba a Railway

Para que la tarea de martes/viernes actualice el Postgres de la nube, define
`DATABASE_URL` de forma permanente en tu PC (variable de entorno de usuario):

```powershell
[Environment]::SetEnvironmentVariable("DATABASE_URL", "postgresql://...proxy.rlwy.net:.../railway", "User")
```

`pipeline\update.cmd` ya llama a `push_to_postgres.py` al final, así que cada
actualización subirá los datos frescos a Railway automáticamente.

---

## Notas
- La web **no** scrapea; solo lee. Todo el scraping sigue en tu PC.
- `shortlist` (jugadores guardados) vive en Postgres y la gestionan los usuarios
  desde la web; el push del scraper no la toca.
- Coste: el plan gratuito/Hobby de Railway suele bastar para esto.

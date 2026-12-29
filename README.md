# VistoDa

Personal tracker for movies, series, anime and stand-up shows, with a read-only demo.

Live: [vistoda.netlify.app](https://vistoda.netlify.app/) (use "Accedi come Demo", no account needed)

![VistoDa preview](./screenshot.png)

## Stack

- Backend: Python, FastAPI, SQLAlchemy, PostgreSQL, JWT
- Frontend: vanilla JavaScript (ES modules, Web Components), Bootstrap 5
- Hosting: Netlify (frontend), Render (backend)
- Movie data: TMDB API

## Local development

Backend (Python 3.12, commands for Windows PowerShell):

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Create `backend/.env` before starting:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string |
| `JWT_EXPIRE_MINUTES` | Token lifetime, default 1440 |
| `ENV` | `development` or `production` |
| `FRONTEND_URL` | Frontend origin, required in production |
| `TMDB_READ_TOKEN` | TMDB read access token |
| `AUTO_CREATE_TABLES` | `1` creates tables and seeds initial data on startup |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NICKNAME` | Initial account |
| `SEED_DEMO_EMAIL`, `SEED_DEMO_PASSWORD`, `SEED_DEMO_NICKNAME` | Demo account |

Use a separate development database: with `AUTO_CREATE_TABLES=1` the app writes to whatever `DATABASE_URL` points to.

Frontend: open the `frontend` folder in VS Code and start Live Server on port 5500.

## Tests

From `backend`, with the virtual environment active. They use an in-memory SQLite database.

```powershell
pip install pytest httpx
python -m pytest
```

## Structure

```
backend/app/        FastAPI app (routers, models, schemas, seeds)
backend/tests/      Tests
frontend/home/      Main page, components and services
frontend/login/     Login page
frontend/shared/    Shared modules
sync_from_db.py     Exports the media list to local JSON files
```

This product uses the TMDB API but is not endorsed or certified by TMDB.

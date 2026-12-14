# Production Deployment Guide: SproutWFS HR

This guide describes how to deploy **SproutWFS HR** (`backend/` FastAPI + PostgreSQL 16 + `frontend/` React SPA) while keeping the public marketing website (`sproutwfs.com`) on GitHub Pages.

---

## Option A: Managed Cloud Blueprint (Render)

The root [`render.yaml`](../render.yaml) provisions:
1. **`sproutwfs-hr-db`** — PostgreSQL 16 managed database
2. **`sproutwfs-hr-api`** — FastAPI web service (`alembic upgrade head && uvicorn app.main:app`)
3. **`sproutwfs-hr-app`** — React + Vite static SPA (`dist/`)

### Steps
1. Sign in to [Render](https://render.com) and select **New → Blueprint**.
2. Connect the repository `RAVEENDRACHANDAGANI123/sproutwfs` (`main` branch).
3. Review generated environment variables:
   - `SECRET_KEY` is generated automatically.
   - `DATABASE_URL` is injected automatically from `sproutwfs-hr-db` (`postgres://` / `postgresql://` URLs are automatically normalized to `postgresql+asyncpg://` by `app/core/config.py`).
   - Update `VITE_API_BASE_URL` on `sproutwfs-hr-app` if you bind a custom API domain (e.g. `https://api.sproutwfs.com/api/v1`).
   - Update `BACKEND_CORS_ORIGINS` on `sproutwfs-hr-api` to match your live frontend origins (`https://sproutwfs.com`, `https://hr.sproutwfs.com`).
4. Apply Blueprint and confirm `GET https://<api-host>/health` returns `{"status": "healthy"}`.

---

## Option B: Docker Compose on Any Linux VPS

Run all three containers (`db`, `backend`, `frontend` Nginx SPA + `/api/` reverse proxy) using [`docker-compose.yml`](../docker-compose.yml):

```bash
export ENVIRONMENT=production
export SECRET_KEY="replace-with-a-random-64-char-secret-key"
export POSTGRES_USER="sprout_user"
export POSTGRES_PASSWORD="replace-with-strong-db-password"
export POSTGRES_DB="sprout_hr_db"

docker compose up --build -d
docker compose ps
```

Terminate HTTPS with a reverse proxy (Caddy, Nginx + Certbot, or Cloudflare Tunnel) pointing `hr.sproutwfs.com` → port `5173` (or `80`) and `api.sproutwfs.com` → port `8000`.

---

## Option C: Deploying Frontend on Vercel + Backend on Render

[`frontend/vercel.json`](../frontend/vercel.json) provides SPA rewrite rules. In Vercel:
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL=https://api.sproutwfs.com/api/v1`

---

## Post-Deploy Checklist

1. **Create initial Super Admin:** Register via `POST /api/v1/auth/register` or promote an initial admin user directly in PostgreSQL (`UPDATE users SET role = 'SUPER_ADMIN' WHERE email = '...';`). Do **not** run `app.seed` with public demo credentials in production.
2. **Verify CORS & HTTPS:** Confirm `/health` and `/docs` load over HTTPS and logins from `https://hr.sproutwfs.com` succeed cleanly.
3. **Optional Marketing Site Integration:** Once `api.sproutwfs.com` is live, you may set `window.SPROUT_API_BASE = 'https://api.sproutwfs.com/api/v1'` on `jobs.html` and `contact.html` so public vacancies and enquiries persist straight into PostgreSQL.

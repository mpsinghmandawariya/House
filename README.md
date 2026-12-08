# RentFlow — House Rent Management System

A full-stack house rent management web application built with **React (Vite)**, **Node.js (Express)**, **PostgreSQL**, and **Docker**.

## Features
- **House Registry**: Displays **House No**, **Resident Name**, **House Photo** (uploadable JPG/PNG/WebP/GIF with fallback), **Monthly Rent**, and **Rent Collection Date**.
- **Past 6 Months Payment Status**: Interactive 6-month history strip (`Paid`, `Pending`, `Overdue`, `Partial`) for every house, plus current-month tracking.
- **Easy Management**:
  - Card view & Table view toggle
  - Search by House No, resident name, or phone
  - Filter by current status or past 6-month overdue history
  - 1-click "Mark Paid" and full Payment Ledger editor for any of the past 6 months or current month
- **Production-Ready Backend & Hosting**:
  - Automatic PostgreSQL schema initialization and optional sample data seeding on first boot
  - Parameterized SQL queries, Helmet security headers, Multer image upload validation, and `/api/health` endpoint
  - Multi-container Docker setup (`postgres:16-alpine`, Node.js API, Nginx reverse proxy)

## Quick Start with Docker (Recommended)

```bash
cp .env.example .env
docker compose up --build -d
```

- **Web App**: http://localhost:8080
- **Backend API Health**: http://localhost:5000/api/health

To stop:
```bash
docker compose down
```

## Local Development (Without Docker)

1. Ensure PostgreSQL is running and create a database `rent_management`.
2. Configure environment variables (or export `DATABASE_URL` / `PG*` vars):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. In another terminal, start the React frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173.

## Hosting Notes
- **VPS / Cloud VM**: Copy the project, configure `.env` with strong PostgreSQL credentials, and run `docker compose up -d --build` behind a TLS reverse proxy (Caddy/Traefik/Cloudflare).
- **Managed PaaS (Render / Railway / Fly.io)**: Deploy `backend/Dockerfile` with a managed PostgreSQL `DATABASE_URL` (`DB_SSL=true`) and persistent volume mounted at `/app/uploads`, and deploy `frontend/` with `VITE_API_URL` pointing to your backend URL.

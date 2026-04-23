# Rural Community Security Intelligence Dashboard
## Setup & Deployment Guide

---

## Quick Start (Frontend Demo — No Backend Required)

```bash
cd frontend
npm install
npm start
# Open http://localhost:3000
# Login with any email/password (demo mode)
```

---

## Full Stack Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- npm 9+

### 1. Environment Configuration
```bash
cp .env.example .env
# Edit .env with your values
```

### 2. Backend Setup
```bash
cd backend
npm install

# Initialize database (PostgreSQL must be running)
psql -U postgres -c "CREATE DATABASE rural_security;"
psql -U postgres -d rural_security -f src/migrations/001_initial.sql

# Seed development users
node src/migrations/seed.js

# Start server
npm run dev   # Development (nodemon)
npm start     # Production
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start     # Development: http://localhost:3000
npm run build # Production build
```

---

## Docker Deployment
```bash
cp .env.example .env
# Fill in .env values

docker-compose up -d

# App: http://localhost:3000
# API: http://localhost:5000
```

---

## Demo Credentials

| Role                | Email                              | Password              |
|---------------------|------------------------------------|-----------------------|
| Administrator       | admin@ruralsecu.ng                 | Admin@Secure2024!     |
| Security Commander  | commander@ruralsecu.ng             | Commander@2024!       |
| Community Reporter  | reporter.chibok@ruralsecu.ng       | Reporter@2024!        |

**2FA is disabled for the admin account in demo mode.**

---

## SMS/WhatsApp Integration

### Termii (Recommended for Nigeria)
1. Register at https://termii.com
2. Get API key from dashboard
3. Set `TERMII_API_KEY` and `TERMII_SENDER_ID` in `.env`

### Twilio WhatsApp
1. Register at https://twilio.com
2. Join WhatsApp Sandbox or upgrade for production
3. Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` in `.env`

---

## Production Security Checklist

- [ ] Change all default passwords in `.env`
- [ ] Generate strong `JWT_SECRET` (256-bit): `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] Enable SSL/TLS (HTTPS) on your server
- [ ] Set `NODE_ENV=production`
- [ ] Configure firewall — only expose ports 80/443
- [ ] Enable PostgreSQL SSL
- [ ] Set up regular encrypted database backups
- [ ] Configure log rotation
- [ ] Review and restrict CORS origins
- [ ] Enable 2FA for all users (set `two_factor_enabled = true` in DB)
- [ ] Register all alert recipients in `alert_recipients` table
- [ ] Test SMS delivery before going live

---

## Role Permissions Summary

| Feature                      | Admin | Commander | Reporter | Observer |
|------------------------------|-------|-----------|----------|----------|
| View Dashboard               | ✅    | ✅        | ✅       | ✅       |
| Report Incident              | ✅    | ✅        | ✅*      | ❌       |
| Verify Incident              | ✅    | ✅        | ❌       | ❌       |
| Update Community Status      | ✅    | ✅        | ❌       | ❌       |
| Acknowledge Alerts           | ✅    | ✅        | ❌       | ❌       |
| Generate Reports             | ✅    | ✅        | ❌       | ❌       |
| Manage Users                 | ✅    | ❌        | ❌       | ❌       |

*Reporters can only report for their assigned community.

---

## API Endpoints

```
POST   /api/auth/login              Login + initiate 2FA
POST   /api/auth/verify-2fa         Verify OTP → JWT token
GET    /api/auth/profile            Get own profile

GET    /api/communities             List all communities
GET    /api/communities/:id         Community + recent incidents
PATCH  /api/communities/:id/status  Update threat status

GET    /api/incidents               List incidents (filtered)
POST   /api/incidents               Create new incident (triggers alerts)
GET    /api/incidents/stats         Aggregated statistics
PATCH  /api/incidents/:id/verify    Mark as verified

GET    /api/alerts                  Alert dispatch log
POST   /api/alerts/:id/acknowledge  Acknowledge + stop escalation

GET    /api/dashboard/summary       Dashboard KPIs
GET    /api/dashboard/heatmap       Heatmap data

GET    /api/reports/generate        Generate PDF/JSON report
```

---

## Architecture

```
┌─────────────────────────────────────────┐
│           React.js Frontend              │
│  Map (Leaflet) · Charts (Recharts)       │
│  Tailwind CSS · Socket.io Client         │
└──────────────┬──────────────────────────┘
               │ HTTPS / WSS
┌──────────────▼──────────────────────────┐
│         Node.js / Express API            │
│  JWT Auth · bcrypt · Helmet · Rate Limit │
│  Socket.io Server · PDF (PDFKit)         │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│           PostgreSQL 15                  │
│  Users · Communities · Incidents         │
│  Alerts · AuditLogs · Recipients         │
└─────────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         External Services                │
│  Termii SMS  ·  Twilio WhatsApp          │
└─────────────────────────────────────────┘
```

---

## Compliance

- **NDPR 2019**: Personal data minimized, encrypted at rest, access logged
- **Defensive only**: No offensive capabilities or weapons guidance
- **Audit trail**: Every action logged with user, IP, timestamp
- **Access control**: Role-based, authenticated sessions, 2FA required
- **Data sharing**: Only with verified law enforcement and humanitarian orgs

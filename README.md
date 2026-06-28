# Marketing Hub

Centralized Digital Marketing & Lead Management Hub — a modular, full-stack platform for multi-platform campaigns, unified leads, landing pages, and bulk SMS.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Shadcn/ui, Lucide React, Recharts
- **Backend:** Next.js API Routes & Server Actions (modular services, separable to Fastify/Express)
- **Database:** PostgreSQL + Prisma ORM
- **Queue:** Redis + BullMQ (async bulk SMS)

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL
- Redis (for SMS queue)

### Setup

```bash
npm install
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), [http://localhost:3000/dashboard](http://localhost:3000/dashboard), and [http://localhost:3000/demo-landing](http://localhost:3000/demo-landing).

## Architecture

```
src/
├── app/                    # Next.js App Router (pages + API routes)
├── components/             # UI, dashboard, landing components
├── lib/                    # db, config, queue, encryption
├── repositories/           # Prisma data access layer
├── services/               # Business logic & external APIs
└── types/                  # Shared TypeScript types
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/leads/capture` | Capture lead from landing page form |
| PATCH | `/api/leads/[id]/status` | Update lead pipeline status |
| POST | `/api/leads/import` | Bulk import leads from Excel |
| POST | `/api/campaigns/[id]/toggle` | Pause/resume campaign via ad APIs |
| POST | `/api/sms/bulk` | Queue bulk SMS via Sparrow |
| GET/POST | `/api/webhooks/meta` | Meta Lead Gen webhook |
| POST | `/api/webhooks/linkedin` | LinkedIn Lead Form webhook |

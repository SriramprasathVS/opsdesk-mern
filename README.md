# OpsDesk — Support Ticket & SLA Tracker

A full-stack MERN support ticket and SLA tracking application built with MongoDB, Express, React (Vite), and Node.js.

## Features
- **Automated SLA Deadlines:** Computes `slaDueAt` automatically upon ticket creation based on priority (`Critical`: 4h, `High`: 8h, `Medium`: 24h, `Low`: 72h).
- **Real-Time KPI Dashboard:** Aggregates total tickets, breakdown by status (`Open`, `In Progress`, `Resolved`, `Closed`), and overdue open tickets via MongoDB aggregation pipelines.
- **Search & Multi-Filter:** Case-insensitive search (`?q=`) across title/description combined with status, priority, and category filters.
- **Strict Workflow Guardrails:** Zod request validation middleware, ObjectId verification, centralized error handling, and mandatory `resolutionNote` enforcement when marking tickets `Resolved`.
- **Integration Test Suite:** Automated API tests using Node's native test runner (`node:test`) and Supertest against an isolated test database.

## Tech Stack
- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express 5, Mongoose 9, Zod
- **Database:** MongoDB (`mongodb://127.0.0.1:27017/opsdesk`)
- **Testing:** `node:test`, Supertest

## Local Setup

### 1. Backend
```bash
cd server
npm install
# Create .env with:
# PORT=5000
# MONGO_URI=mongodb://127.0.0.1:27017/opsdesk
npm run dev

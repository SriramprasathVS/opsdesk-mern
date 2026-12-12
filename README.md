# OpsDesk — Support Ticket & SLA Tracker

A full-stack MERN support ticket and SLA tracking application built with MongoDB, Express, React (Vite), and Node.js to help engineering and IT support teams track incidents, enforce Service Level Agreement (SLA) deadlines, and monitor resolution metrics in real time.

## Features & Functionality
- **Automated SLA Calculation:** Computes `slaDueAt` automatically upon ticket creation based on priority (`Critical`: 4h, `High`: 8h, `Medium`: 24h, `Low`: 72h) and highlights breached open tickets.
- **Real-Time KPI Summary:** Aggregates total tickets, counts per status (`Open`, `In Progress`, `Resolved`, `Closed`), and overdue open tickets via MongoDB aggregation pipelines.
- **Search & Multi-Criteria Filtering:** Case-insensitive search (`?q=`) across title and description combined with status, priority, and category filters.
- **Strict Workflow Guardrails:** Zod request validation middleware, MongoDB ObjectId validation, centralized error handling, and mandatory `resolutionNote` enforcement before marking tickets `Resolved`.
- **Slide-Over Detail Drawer & Modal Creation:** Clean single-page workflow for logging new tickets, inspecting SLA status, updating progress, and deleting resolved items.

## Technologies Used
- **Frontend:** React.js, Vite, CSS
- **Backend:** Node.js, Express.js (v5), Mongoose (v9), Zod
- **Database:** MongoDB (`mongodb://127.0.0.1:27017/opsdesk`)
- **Testing:** Node.js native test runner (`node:test`), Supertest
- **AI Assistant:** Code0 VS Code Extension (`frigga.code0`)

## Screenshots / Demonstration

### 1. Dashboard & KPI Summary
![OpsDesk Dashboard](docs/screenshots/Dashboard.png)

### 2. Ticket List & SLA Status View
![OpsDesk Ticket Overview](docs/screenshots/Dashboard_2.png)

### 3. Creating a New Ticket
![Creating a Ticket](docs/screenshots/Creating_ticket.png)

### 4. Multi-Criteria Filter & Search
![Applying Filters](docs/screenshots/Applying_Filter.png)

### 5. Ticket Status Transition (`In Progress`)
![Ticket In Progress](docs/screenshots/In_progress.png)

### 6. Resolving a Ticket with Mandatory Resolution Note
![Resolving a Ticket](docs/screenshots/Solving_Problem.png)


## Application Architecture
```text
opsdesk-mern/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # Centralized API client
│       ├── components/      # KPI cards, FilterBar, TicketTable, CreateModal, DetailDrawer
│       └── App.jsx          # State management & SLA breach computation
├── server/                  # Express + Mongoose REST API
│   ├── config/              # MongoDB connection setup
│   ├── middleware/          # Zod payload validation & centralized error handler
│   ├── models/              # Mongoose Ticket schema + pre-save SLA calculation hook
│   ├── routes/              # /api/tickets CRUD & /api/tickets/stats aggregation routes
│   ├── tests/               # Supertest API integration test suite
│   ├── app.js               # Express app configuration
│   └── server.js            # HTTP server entry point
└── README.md

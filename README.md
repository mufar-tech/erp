# MuFar Business ERP

Modern cloud-based ERP and business management platform inspired by BUSY, Tally, and Zoho Books, with simpler UX and mobile-first design.

## Modules

- Dashboard with real-time analytics
- User Management with RBAC
- Customer & Supplier Management
- Product & Inventory Management
- Sales & Purchase Invoicing (GST support)
- Accounting (Trial Balance, P&L, Balance Sheet)
- Expense Management
- GST Reports (GSTR-1, HSN Summary)
- Reports & Export (Excel/PDF)
- WhatsApp Integration
- AI Business Assistant
- CRM (Leads, Pipeline)
- Task Management
- Forms Builder
- Notifications Engine
- Multi-Tenant Architecture

## Tech Stack

- **Frontend:** React + Vite, Tailwind CSS, React Query, Recharts
- **Backend:** Node.js, Express.js, MongoDB (Mongoose)
- **Auth:** JWT + Refresh Tokens
- **Storage:** Cloudinary
- **Deployment:** Vercel (frontend), Render (backend)

## Cloning & Installation

### Prerequisites

- **Node.js** (v16 or later) and **npm**
- **MongoDB** — a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster or a local MongoDB instance
- **Git**

### 1. Clone the repository

```bash
git clone https://github.com/mufar-tech/erp.git
cd erp
```

> If you host a copy under your own GitHub account, replace the URL with your fork.

### 2. Install dependencies

```bash
npm run install:all
```

This installs dependencies for both the `server/` and `client/` folders.

### 3. Configure environment variables

Create the `.env` files from the provided examples:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**Server (`server/.env`):**

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Your MongoDB connection string — create a free cluster on MongoDB Atlas if needed |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Change to strong random values |
| `CLOUDINARY_*` | Required only for image uploads (free account at Cloudinary) |
| `TWILIO_*` | Required only for WhatsApp integration |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Default admin account created on first run |
| `FRONTEND_URL` | URL of the running frontend (default `http://localhost:5173`) |

**Client (`client/.env`):**

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API URL (default `http://localhost:5000/api`) |

### 4. Run in development

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

Log in with the default admin credentials from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env`.

### 5. Build for production

```bash
npm run build:client
npm run start:server
```

Serve the built `client/dist/` folder with any static host (e.g. Vercel) and run the backend on the server.

## Deployment

### Frontend (Vercel)
```bash
cd client
npm run build
# Deploy the dist/ folder to Vercel
```

### Backend (Render)
1. Push server/ to a Git repository
2. Create a new Web Service on Render
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add environment variables from server/.env.example

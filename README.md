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

## Quick Start

```bash
# Install dependencies
npm run install:all

# Configure environment
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI, JWT secrets, etc.

# Run development
npm run dev
```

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

# RideGreen

An eco-friendly ride-sharing platform for institutional communities (colleges/universities). Students can carpool, track CO₂ savings, chat in real-time, and pay securely — all within a closed, verified network.

![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Express-green?style=flat-square&logo=node.js)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-green?style=flat-square&logo=mongodb)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8-black?style=flat-square&logo=socket.io)

---

## Features

**For Students**
- Register with an institutional email (e.g. `@gndec.ac.in`, `@gndu.ac.in`)
- Upload Student ID → admin verifies → unlock ride booking
- Set up payment profile (UPI or cash) and vehicle details to create rides
- Search, book, and manage rides with real-time availability
- In-app chat between driver and passengers
- Live GPS location tracking during active rides
- Rate drivers/passengers after ride completion
- Razorpay payment integration for fare settlement
- CO₂ savings dashboard (0.12 kg saved per km shared)
- Earning history for drivers

**For Admins**
- Separate admin login with independent JWT session
- Verify or reject student ID submissions with notes
- Ban/unban users
- Manage and moderate all rides
- View platform-wide CO₂ and usage analytics

**Platform**
- WebSocket-powered real-time notifications and chat
- Auto-cancel unbooked rides via cron job (every 5 min)
- Cloudinary storage for student IDs and driving licences
- Email notifications via Brevo/Resend
- Security headers (X-Frame-Options, XSS protection, etc.)

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Redux Toolkit, Tailwind CSS, React Router v7 |
| Maps | Leaflet + React-Leaflet |
| Charts | Recharts |
| Real-time | Socket.io (client + server) |
| Backend | Node.js, Express 5 |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh tokens) |
| Payments | Razorpay |
| File Storage | Cloudinary (via Multer) |
| Email | Brevo (Sendinblue) + Resend |
| Scheduling | node-cron |

---

## Project Structure

```
ridegreen/
├── backend/
│   ├── controllers/       # Business logic per domain
│   ├── models/            # Mongoose schemas
│   ├── routes/            # Express route definitions
│   ├── middleware/        # Auth, upload, verification
│   ├── socket/            # Socket.io server setup
│   ├── utils/             # JWT, email, Razorpay, geo helpers
│   └── server.js
└── frontend/
    └── src/
        ├── api/           # Axios API modules per domain
        ├── components/    # Shared UI components
        ├── pages/         # Route-level page components
        ├── store/         # Redux store, slices, thunks
        ├── services/      # Token refresh, WebSocket service
        └── utils/         # API interceptor, JWT decoder
```

---

## Onboarding Flow

New students go through a 4-step onboarding before they can use the platform:

1. **Upload Student ID** → stored on Cloudinary, status set to `pending`
2. **Admin verification** → admin approves or rejects with a note
3. **Payment profile** → choose UPI (with UPI ID) or cash
4. **Vehicle setup** *(optional — required to create rides)* → upload driving licence + vehicle details

After steps 1–3, a student can **book rides**. After step 4, they can also **create rides**.

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)

### Install

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### Environment Variables

**`backend/.env`**
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017
DB_NAME=Ridegreen
JWT_SECRET=your_jwt_secret

# Institutional email domains (comma-separated)
ALLOWED_EMAIL_DOMAINS=gndec.ac.in,gndu.ac.in

FRONTEND_URL=http://localhost:5173

# Brevo email
BREVO_API_KEY=your_brevo_key
BREVO_USER=your_sender@example.com

# Razorpay
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**`frontend/.env`**
```env
VITE_APP_API_BASEURL=http://localhost:5000/api
```

### Run

```bash
# Backend (http://localhost:5000)
cd backend && npm run dev

# Frontend (http://localhost:5173)
cd frontend && npm run dev
```

On first startup, a default admin account is created automatically:
- **Email:** `admin@ridegreen.com`
- **Password:** `Admin@123`

---

## API Routes

| Prefix | Domain |
|---|---|
| `/api/auth` | Registration, login, email verification, password reset |
| `/api/users` | Profile, avatar, preferences |
| `/api/rides` | Create, edit, start, end, cancel rides |
| `/api/search` | Ride search with filters |
| `/api/bookings` | Book, leave, accept bookings |
| `/api/chat` | Ride chat messages |
| `/api/location` | GPS location updates |
| `/api/ratings` | Post-ride ratings |
| `/api/payment` | Razorpay order creation and verification |
| `/api/co2` | CO₂ savings logs and stats |
| `/api/onboarding` | Student ID, payment profile, vehicle setup |
| `/api/admin` | Admin auth, user/ride management, analytics |

---

## Deployment

```bash
# Build frontend
cd frontend && npm run build
# Deploy dist/ to Vercel, Netlify, etc.

# Backend — set NODE_ENV=production and update FRONTEND_URL + MONGO_URI
cd backend && npm run dev  # or use pm2 / your process manager
```

The `frontend/vercel.json` is already configured for SPA routing on Vercel.

---

## License

ISC

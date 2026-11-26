# 🕒 Smart Queue System with Real-Time Analytics

A full-stack web application designed to eliminate boring wait times through gamification while empowering service staff with real-time operational analytics.

---

## 🌟 Key Features

* **Gamified Waiting Line:** Integrated Snake game with both keyboard controls (desktop) and touch swipe gestures (mobile) to keep customers engaged.
* **Live Tech News Ticker:** Interactive, clickable news ticker streaming live updates via RSS feed.
* **Persistent Queue Sessions:** Customer ticket sessions are preserved in local storage across browser refreshes and mobile lock screens.
* **Staff Analytics Dashboard:** Real-time visibility into active queue length, customers served, and dynamically calculated **Average Wait Time** in minutes.
* **Robust FIFO Flow:** Backend auto-increments ticket numbers safely to prevent race condition collisions and tracks complete ticket lifecycles (`joinedAt` &rarr; `completedAt`).
* **Responsive & Mobile-Optimized:** Designed to work smoothly on both desktop counters and mobile customer devices.

---

## 📸 Screenshots

<img width="1407" height="960" alt="Dashboard" src="https://github.com/user-attachments/assets/58b10152-45f2-4185-8fe8-4ccfc979b2ae" />
<img width="1404" height="910" alt="AdminDashboard" src="https://github.com/user-attachments/assets/b40fa540-d7e6-4459-9808-0586bad250c7" />

---

## 🛠️ Tech Stack

* **Frontend:** React 19, Vite, React Router 7, Axios, CSS3 Keyframe Animations
* **Backend:** Node.js, Express 5, Mongoose 9, CORS, Dotenv
* **Database:** MongoDB
* **External APIs:** RSS2JSON (The Verge live feed)

---

## 📁 Project Structure

```text
Digital Queue System/
├── backend/
│   ├── models/
│   │   └── Ticket.js        # Mongoose ticket schema & statuses
│   ├── .env.example         # Template for environment variables
│   ├── package.json         # Backend scripts and dependencies
│   ├── server.js            # Express API server & DB connection
│   └── .gitignore           # Backend ignore rules
├── frontend/
│   ├── public/              # Static assets & SVG icons
│   ├── src/
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx  # Staff management & analytics
│   │   │   └── CustomerView.jsx    # Customer ticket view & Snake game
│   │   ├── apiConfig.js     # Centralized API base URL config
│   │   ├── App.jsx          # Route configuration
│   │   ├── index.css        # Global CSS styles
│   │   └── main.jsx         # Vite entry point
│   ├── package.json         # Frontend scripts and dependencies
│   ├── vite.config.js       # Vite build configuration
│   └── .gitignore           # Frontend ignore rules
├── .gitignore               # Root Git ignore rules
└── README.md                # Project documentation
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/news` | Fetches queue announcements and system status |
| `POST` | `/api/tickets` | Creates a new queue ticket (`{ customerName?: string }`) |
| `GET` | `/api/tickets` | Returns all tickets sorted by join time (Admin view) |
| `GET` | `/api/tickets/:id` | Returns single ticket status (Customer polling) |
| `PATCH` | `/api/tickets/:id` | Updates ticket status (`Waiting`, `Serving`, `Completed`) |

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)
Create a `.env` file in the `backend/` folder (or copy from `.env.example`):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/digital_queue_db
```

### Frontend (`frontend/.env` - Optional)
If running the backend on a remote host or different port, create a `.env` file in `frontend/`:

```env
VITE_API_URL=http://127.0.0.1:5000
```

---

## 🚀 Quickstart Guide

### 1. Prerequisites
* [Node.js](https://nodejs.org/) (v18+ recommended)
* [MongoDB](https://www.mongodb.com/try/download/community) running locally on port `27017` or a MongoDB Atlas URI

### 2. Backend Setup
```bash
cd backend
npm install
npm start
```
The server will start on `http://127.0.0.1:5000`.

### 3. Frontend Setup
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🖥️ Application Routes

* **Customer Queue Page:** `http://localhost:5173/`  
  Customers can enter their name, grab a ticket number, and play Snake while waiting.
* **Staff Dashboard:** `http://localhost:5173/admin`  
  Staff can call next tickets, complete consultations, and view real-time average wait time analytics.

---

## 🔒 Security & Code Quality

* Environment variables and local secrets (`.env`) are strictly excluded from version control via `.gitignore`.
* Sensitive dependencies (`node_modules/`) are ignored.
* Frontend code is validated against ESLint rules with 0 warnings/errors.

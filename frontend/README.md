# 🖥️ Smart Queue System — Frontend

This is the React + Vite frontend client for the Smart Queue System.

## 📸 Screenshots

<img width="1407" height="960" alt="Dashboard" src="https://github.com/user-attachments/assets/58b10152-45f2-4185-8fe8-4ccfc979b2ae" />
<img width="1404" height="910" alt="AdminDashboard" src="https://github.com/user-attachments/assets/b40fa540-d7e6-4459-9808-0586bad250c7" />

## 🚀 Available Scripts

In the `frontend` directory, you can run:

* **`npm run dev`**: Runs the development server at `http://localhost:5173`.
* **`npm run build`**: Builds the production-ready bundle into the `dist/` directory.
* **`npm run preview`**: Locally previews the production build.
* **`npm run lint`**: Runs ESLint across all source files.

## ⚙️ Configuration

By default, the client communicates with the backend at `http://127.0.0.1:5000`.

To override this for LAN testing or production, create a `.env` file inside `frontend/`:

```env
VITE_API_URL=http://<your-backend-ip-or-domain>:5000
```

## 📱 Features

* **Customer Portal (`/`):** Ticket issuance, live status polling, and gamified Snake waiting room with desktop arrow keys and mobile swipe controls.
* **Staff Admin Dashboard (`/admin`):** Real-time queue counters, "Call Next" FIFO flow, and automated average wait time calculation.

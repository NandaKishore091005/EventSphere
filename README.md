# EventSphere — Smart College Event Discovery & Recommendation Platform

EventSphere is a full-stack, SaaS-style college event discovery and AI recommendation platform built with **React + Vite + Tailwind CSS**, **Django REST Framework**, **MySQL**, and **Scikit-learn (TF-IDF + Cosine Similarity)**.

Students can search, filter, bookmark, register for, and receive personalized event recommendations across hackathons, workshops, coding contests, cultural festivals, sports tournaments, management summits, and tech fests. Organizers get a dedicated event management dashboard with poster uploads and live analytics, while administrators moderate event approvals, users, colleges, and categories.

---

## ✨ Key Features

### Student Module
- **Home Page**: Hero search, featured events, trending events, upcoming events, popular categories, and AI-recommended picks.
- **Explore Events**: Live search, filter by category, college, city, and date, sort by upcoming/popularity/deadline/newest, with pagination.
- **Event Details**: Poster banner, organizer contact, venue, deadline countdown, capacity bar, one-click register & bookmark.
- **My Registrations**: View registration status, dates, venues, and cancel upcoming registrations.
- **Bookmarks**: Save and manage favorite events (also feeds the ML recommendation engine).
- **Student Profile**: Update college, department, year, city, bio, and areas of interest.
- **Authentication**: Secure JWT auth with register, login, logout (token blacklisting), forgot/reset password, and role-based access control.

### AI Recommendation Engine (`backend/recommendations/engine.py`)
- Uses **Pandas** and **Scikit-learn (`TfidfVectorizer` + `cosine_similarity`)** — zero hardcoded recommendations.
- Combines explicit student **interests**, **department/bio**, and weighted **interaction history** (registrations > bookmarks > views).
- Vectorizes event titles, categories, tags, descriptions, and college metadata.
- Applies contextual boosts for **city/location match**, **upcoming event dates**, **open registration deadlines**, and **available seat capacity**.
- Excludes already-registered events and returns transparent **match scores (%)**, **cosine similarity**, and **human-readable match reasons**.

### Event Organizer Module
- Dedicated dashboard with KPI cards and **Recharts** performance analytics (registrations, views, bookmarks).
- Create, edit, cancel, or delete events with image poster uploads (`multipart/form-data`).
- Set seat capacity, entry fee, registration deadline, and AI keywords/tags.
- New events enter `pending` status until approved by an administrator.
- View registered students list per event.

### Administrator Module
- Platform analytics with category bar chart and event status pie chart.
- Pending approval queue with one-click **Approve** or **Reject** (with feedback reason sent as organizer notification).
- Manage all events, users (activate/deactivate), colleges, and event categories.

---

## 🗂 Project Structure

```text
EventSphere/
├── frontend/
│   ├── public/posters/          # Crisp generated SVG posters for demo events
│   ├── src/
│   │   ├── components/          # EventCard, Navbar, Footer, ProtectedRoute, CommonUI
│   │   ├── context/             # AuthContext (JWT), ToastContext
│   │   ├── layouts/             # MainLayout
│   │   ├── pages/               # Student, Auth, Organizer, and Admin pages
│   │   ├── services/            # Axios instance with auto JWT refresh
│   │   ├── utils/               # Date, currency, and badge formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── backend/
│   ├── config/                  # Settings (MySQL default), URLs, exceptions, PyMySQL hook
│   ├── users/                   # Custom User, Interest, StudentProfile, OrganizerProfile, Notification
│   ├── colleges/                # College model & API
│   ├── events/                  # EventCategory, Event, Admin APIs, seed command, tests
│   ├── registrations/           # Registration, Bookmark, EventInteraction APIs
│   ├── recommendations/         # TF-IDF + Cosine Similarity engine & API
│   ├── manage.py
│   └── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## 🗄 Database Schema (11 Relational Tables)

1. `users` — Custom auth model (`student`, `organizer`, `admin`)
2. `colleges` — Partner colleges with city/state metadata
3. `student_profiles` — College, department, year, city, M2M `interests`
4. `organizer_profiles` — College, organization name, designation, verification
5. `interests` — Standardized topic tags for ML matching
6. `event_categories` — Event types with icon & brand color
7. `events` — Full event details, deadline, capacity, status, views, approval audit fields
8. `registrations` — Unique `(student, event)` constraint, status tracking
9. `bookmarks` — Unique `(student, event)` saved events
10. `event_interactions` — Weighted `view`, `bookmark`, `register`, `cancel`, `share` history
11. `notifications` — In-app alerts for approvals, rejections, and registrations

---

## 🚀 Getting Started in VS Code (Beginner Guide)

### 1. Open the Project
Open `EventSphere/` inside VS Code and open two terminals (`Terminal → New Terminal`).

### 2. MySQL Database Setup
Start MySQL Server, open MySQL Workbench or terminal, and run:
```sql
CREATE DATABASE eventsphere_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Configure Backend Environment
Copy `.env.example` to `backend/.env` and enter your MySQL credentials:
```env
USE_SQLITE=False
DB_NAME=eventsphere_db
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_HOST=127.0.0.1
DB_PORT=3306
```
*(Tip: To preview immediately without setting up MySQL first, set `USE_SQLITE=True`.)*

### 4. Run Backend (Terminal 1)
```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_eventsphere
python manage.py runserver
```
Backend API runs at `http://127.0.0.1:8000/api/` (health check: `http://127.0.0.1:8000/api/health/`).

### 5. Run Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

> **Windows PowerShell note**: If `npm` says *"running scripts is disabled"*, run `npm.cmd install` and `npm.cmd run dev` instead.

---

## 🔑 Demo Login Accounts (Created by `seed_eventsphere`)

| Role | Email | Password | Highlights |
| --- | --- | --- | --- |
| **Student** | `aarav@student.edu` | `Student@123` | AI, Data Science, Web & Cloud interests (Hyderabad) |
| **Student** | `ananya@student.edu` | `Student@123` | Music, Dance, Film & Finance interests (Mumbai) |
| **Student** | `karthik@student.edu` | `Student@123` | Cybersecurity, Blockchain & AI interests (Delhi) |
| **Organizer** | `organizer.nith@eventsphere.edu` | `Organizer@123` | Manages NITH events & analytics |
| **Admin** | `admin@eventsphere.edu` | `Admin@123` | Reviews 3 pending events & platform analytics |

---

## 📡 API Reference

### Authentication (`/api/auth/`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register/` | Register Student or Organizer |
| `POST` | `/api/auth/login/` | Authenticate and receive JWT tokens |
| `POST` | `/api/auth/logout/` | Blacklist refresh token |
| `POST` | `/api/auth/refresh/` | Refresh access token |
| `GET/PUT` | `/api/auth/profile/` | Fetch or update profile & interests |
| `POST` | `/api/auth/forgot-password/` | Generate password reset link |
| `POST` | `/api/auth/reset-password/` | Confirm new password with token |
| `GET` | `/api/auth/interests/` | List available interest tags |
| `GET/POST` | `/api/auth/notifications/` | Fetch notifications / mark all read |

### Events, Colleges & Categories
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/events/home/` | Featured, trending, upcoming, categories & stats |
| `GET` | `/api/events/` | List approved events (search, category, college, city, date, sort, page) |
| `GET` | `/api/events/:id/` | Retrieve event details (logs student view interaction) |
| `POST` | `/api/events/` | Create event (Organizer/Admin; defaults to `pending` for Organizers) |
| `PUT/PATCH` | `/api/events/:id/` | Update event (Owner/Admin only) |
| `DELETE` | `/api/events/:id/` | Delete event (Owner/Admin only) |
| `POST` | `/api/events/:id/cancel/` | Cancel event |
| `GET` | `/api/events/:id/attendees/` | View registered students |
| `GET` | `/api/events/my-events/` | Organizer's own events |
| `GET` | `/api/events/organizer-analytics/` | Organizer KPIs & chart series |
| `GET/POST` | `/api/colleges/` | List colleges (public) / add college (Admin) |
| `GET/POST` | `/api/events/categories/` | List categories (public) / add category (Admin) |

### Registrations, Bookmarks & AI Recommendations
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/registrations/` | Register student (checks duplicate, deadline & capacity) |
| `GET` | `/api/registrations/` | List current user's registrations |
| `DELETE` | `/api/registrations/:id/` | Cancel upcoming registration |
| `POST/GET/DELETE` | `/api/bookmarks/` | Manage bookmarked events |
| `GET` | `/api/recommendations/?limit=8` | Personalized TF-IDF + Cosine Similarity picks |

### Admin (`/api/admin/`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard/` | KPI stats & analytics chart data |
| `GET` | `/api/admin/pending-events/` | Pending approval queue |
| `GET` | `/api/admin/events/` | List all events across statuses |
| `POST` | `/api/admin/events/:id/approve/` | Approve event & notify organizer |
| `POST` | `/api/admin/events/:id/reject/` | Reject event with feedback reason |
| `GET` | `/api/admin/users/` | List all users |
| `POST` | `/api/admin/users/:id/toggle/` | Activate/deactivate user |

---

## 🧪 Running Automated Tests

```powershell
cd backend
python manage.py test events --verbosity=2
```

Tests verify registration, JWT login, public approval visibility, search & filtering, organizer ownership isolation, admin RBAC, duplicate/deadline/capacity registration rules, bookmarks CRUD, and TF-IDF recommendation personalization.

---

## 📸 Screenshots

Add screenshots of your running deployment here:
- `docs/home.png` — Home Page & Hero Search
- `docs/recommendations.png` — AI Personalized Recommendations
- `docs/explore.png` — Explore Events & Filters
- `docs/organizer.png` — Organizer Dashboard & Charts
- `docs/admin.png` — Admin Approval Queue & Analytics

---

## 🌐 Deployment & GitHub Setup

### GitHub
```powershell
git init
git add .
git commit -m "Initial commit: EventSphere full-stack platform"
git branch -M main
git remote add origin https://github.com/<your-username>/EventSphere.git
git push -u origin main
```

### Production Deployment
- **Frontend**: Deploy `frontend/` to **Vercel** or **Netlify**. Set `VITE_API_BASE_URL` to your deployed backend URL (e.g. `https://api.yourdomain.com/api`).
- **Backend**: Deploy `backend/` to **Render**, **Railway**, or **AWS EC2** using Gunicorn (`gunicorn config.wsgi:application`). Set `DEBUG=False`, a strong `SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and managed **MySQL** credentials (`USE_SQLITE=False`).

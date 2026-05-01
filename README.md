# ⚡ TaskFlow — Production-Ready REST API

A scalable full-stack task management system built with **Node.js + Express + PostgreSQL + React**.
Designed to demonstrate production-grade backend engineering: clean architecture, JWT auth, RBAC, and real-world best practices.

---

## 🗂️ Project Structure

```
taskflow/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # DB schema (User, Task, enums)
│   ├── src/
│   │   ├── config/
│   │   │   ├── app.js             # Centralized env config
│   │   │   └── database.js        # Prisma client singleton
│   │   ├── controllers/           # HTTP adapters (thin layer)
│   │   │   ├── auth.controller.js
│   │   │   ├── task.controller.js
│   │   │   └── admin.controller.js
│   │   ├── services/              # Business logic lives here
│   │   │   ├── auth.service.js
│   │   │   ├── task.service.js
│   │   │   └── admin.service.js
│   │   ├── middlewares/
│   │   │   ├── auth.js            # authenticate + authorize(role)
│   │   │   ├── validate.js        # Joi schema factory
│   │   │   └── errorHandler.js    # Global error + 404 handler
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── task.routes.js
│   │   │   └── admin.routes.js
│   │   ├── validations/           # Joi schemas per entity
│   │   │   ├── auth.validation.js
│   │   │   └── task.validation.js
│   │   ├── utils/
│   │   │   ├── jwt.js             # Token generation + verification
│   │   │   ├── apiResponse.js     # Uniform JSON response wrapper
│   │   │   ├── logger.js          # Winston structured logging
│   │   │   └── seed.js            # Demo data seeder
│   │   ├── app.js                 # Express app (middleware, routes)
│   │   └── server.js              # Entry point + graceful shutdown
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js     # Global auth state (login/logout)
│   │   ├── hooks/
│   │   │   └── useTasks.js        # Task CRUD hook
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   ├── RegisterPage.js
│   │   │   └── DashboardPage.js   # Protected, filter/paginate tasks
│   │   ├── components/
│   │   │   └── TaskModal.js       # Create/edit modal
│   │   ├── utils/
│   │   │   └── axios.js           # Axios instance + interceptors
│   │   └── App.js                 # Router + protected routes
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
└── TaskFlow.postman_collection.json
```

---

## ⚙️ Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:pass@localhost:5432/taskflow_db` |
| `JWT_SECRET` | Access token signing key (≥32 chars) | `a_long_random_secret_string_here` |
| `JWT_EXPIRES_IN` | Access token expiry | `7d` |
| `JWT_REFRESH_SECRET` | Refresh token signing key (≥32 chars) | `another_long_random_secret_here` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry | `30d` |
| `BCRYPT_ROUNDS` | bcrypt cost factor | `12` |
| `PORT` | Server port | `5000` |
| `CLIENT_URL` | Frontend origin for CORS | `http://localhost:3000` |

---

## 🚀 Running Locally

### Prerequisites
- Node.js ≥ 18
- PostgreSQL 14+
- npm

### Backend

```bash
cd backend

# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL and secrets

# 3. Run Prisma migrations (creates tables)
npx prisma migrate dev --name init

# 4. Seed demo data (admin + user + sample tasks)
node src/utils/seed.js

# 5. Start dev server (auto-reload)
npm run dev
# → http://localhost:5000
# → Swagger docs: http://localhost:5000/api-docs
```

### Frontend

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Start dev server
npm start
# → http://localhost:3000
```

---

## 🐳 Running with Docker

```bash
# From project root
docker-compose up --build

# Services:
# Backend:  http://localhost:5000
# Frontend: http://localhost:3000
# Swagger:  http://localhost:5000/api-docs
# DB:       localhost:5432
```

---

## 🔌 API Overview

Base URL: `http://localhost:5000/api/v1`

### Auth Endpoints (Public)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register new user |
| `POST` | `/auth/login` | Login, receive token pair |
| `POST` | `/auth/refresh` | Refresh access token |
| `GET` | `/auth/me` | Get current user profile 🔒 |

### Task Endpoints (Authenticated)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/tasks` | Get tasks (paginated, filtered) |
| `POST` | `/tasks` | Create a task |
| `GET` | `/tasks/:id` | Get task by ID |
| `PUT` | `/tasks/:id` | Update task |
| `DELETE` | `/tasks/:id` | Delete task |

**Query params for GET /tasks:**
`page`, `limit`, `status` (TODO/IN_PROGRESS/DONE), `priority` (LOW/MEDIUM/HIGH), `search`, `sortBy`, `sortOrder`

### Admin Endpoints (ADMIN role only)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/users` | List all users |
| `GET` | `/admin/stats` | System-wide stats |
| `PATCH` | `/admin/users/:id/role` | Update user role |

---

## 🔐 Authentication Flow

```
Client                        Server
  │                              │
  ├─ POST /auth/login ──────────►│
  │                              │ 1. Validate email/password
  │                              │ 2. bcrypt.compare(password, hash)
  │                              │ 3. Generate accessToken (7d) + refreshToken (30d)
  │◄── { accessToken, refresh } ─┤
  │                              │
  ├─ GET /tasks                  │
  │  Authorization: Bearer <AT> ►│
  │                              │ 1. jwt.verify(token, JWT_SECRET)
  │                              │ 2. Fetch user from DB (ensures user still exists)
  │                              │ 3. Attach user to req.user
  │◄── { tasks } ────────────────┤
  │                              │
  ├─ (AT expires) ───────────────┤
  ├─ POST /auth/refresh ─────────►│ verifyRefreshToken → new token pair
  │◄── { new tokens } ───────────┤
```

---

## 🗃️ Database Schema

```
users
  id          UUID PK
  name        VARCHAR
  email       VARCHAR UNIQUE
  password    VARCHAR (bcrypt hash)
  role        ENUM(USER, ADMIN)
  created_at  TIMESTAMP
  updated_at  TIMESTAMP

tasks
  id          UUID PK
  title       VARCHAR(200)
  description TEXT nullable
  status      ENUM(TODO, IN_PROGRESS, DONE)
  priority    ENUM(LOW, MEDIUM, HIGH)
  user_id     UUID FK → users.id (CASCADE DELETE)
  created_at  TIMESTAMP
  updated_at  TIMESTAMP
```

**Relationships:** One User → Many Tasks. Deleting a user cascades to their tasks.

---

## 📊 HTTP Status Codes Used

| Code | When |
|---|---|
| `200` | Successful GET / UPDATE / DELETE |
| `201` | Successful POST (resource created) |
| `400` | Validation error / bad input |
| `401` | Missing/expired/invalid token |
| `403` | Authenticated but insufficient role |
| `404` | Resource not found |
| `409` | Conflict (duplicate email) |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |

---

## 📈 Scalability Design

### Current Architecture
```
Client → Nginx → Express API → PostgreSQL
```

### Scaling Path

**1. Horizontal Scaling (stateless API)**
Since all state is in PostgreSQL and tokens are verified via `JWT_SECRET` (not session store),
you can run multiple API instances behind a load balancer with zero code changes:
```
                ┌─► API instance 1 ─┐
Client → LB ────┤                   ├──► PostgreSQL
                └─► API instance 2 ─┘
```

**2. Redis Caching Layer**
Add Redis for:
- `GET /tasks` — cache per user with 60s TTL, invalidate on write
- Rate limit counters (replace in-memory `express-rate-limit` store)
- Refresh token denylist (for logout invalidation)

```js
// Example cache-aside pattern in task.service.js:
const cacheKey = `tasks:${userId}:${JSON.stringify(query)}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);
const data = await prisma.task.findMany(...);
await redis.setEx(cacheKey, 60, JSON.stringify(data));
return data;
```

**3. Microservices Transition**
The current folder structure maps cleanly to services:
- `auth.service` → Auth microservice (handles tokens, users)
- `task.service` → Tasks microservice
- `admin.service` → Admin microservice

Communication: REST or message broker (RabbitMQ/Kafka for async).

**4. Database Scaling**
- Read replicas: route `findMany` to replica, writes to primary
- Connection pooling: PgBouncer in front of PostgreSQL
- Prisma already supports read replica routing via `datasource` config

---

## 🔒 Security Checklist

- ✅ Passwords hashed with bcrypt (12 rounds)
- ✅ JWT signed with strong secret (env var, never hardcoded)
- ✅ Refresh token pattern (short-lived access tokens)
- ✅ Helmet.js (secure HTTP headers: XSS, HSTS, CSRF, clickjacking)
- ✅ CORS restricted to known origin
- ✅ Rate limiting on all routes (stricter on auth endpoints)
- ✅ Input validation + sanitization via Joi (strip unknown fields)
- ✅ Request body size limit (10kb)
- ✅ Ownership checks on every task operation
- ✅ Timing-safe password comparison (prevents user enumeration)
- ✅ Non-root Docker user
- ✅ SQL injection prevention via Prisma ORM (parameterized queries)

---

## 🎬 Demo Walkthrough Script

### 1. Architecture Overview
> "The backend follows a layered architecture: Routes define URL patterns and apply middleware,
> Controllers parse request/response, Services contain all business logic, and the Database layer
> is abstracted via Prisma ORM. This separation means each layer can be tested independently."

### 2. Auth Flow
> "Registration hashes the password with bcrypt at 12 rounds, stores the user, then returns
> a JWT access token (7-day expiry) and a refresh token (30-day). Every protected route passes
> through the `authenticate` middleware which verifies the token signature AND re-checks the user
> exists in DB — so deleting a user immediately invalidates their tokens."

### 3. RBAC Demo
> "The `authorize('ADMIN')` middleware is a factory that takes allowed roles and returns a
> middleware function. Try hitting GET /admin/stats as a regular user — you'll get a 403.
> Log in as admin and the same request succeeds. The role check is enforced server-side,
> never trusted from the client."

### 4. CRUD with Ownership
> "When a user fetches tasks, the service automatically filters by `userId`. Admins bypass
> this filter and see all tasks. If a user tries to edit another user's task, the ownership
> check in the service throws a 403 before any DB write happens."

### 5. Frontend
> "The React app uses an Axios interceptor to automatically attach the Bearer token to every
> request. If a 401 is received, it transparently calls /auth/refresh and retries the original
> request — the user never sees an error. Protected routes use React Router guards."

---

## 🧪 Demo Credentials (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@taskflow.com | Admin@1234 |
| User | premaarya@taskflow.com | User@1234 |

---

## 📦 Bonus Features Implemented

- ✅ Winston structured logging (HTTP + error logs)
- ✅ Morgan HTTP access logs piped through Winston
- ✅ Rate limiting (global + strict auth limiter)
- ✅ Refresh token rotation
- ✅ Swagger UI at `/api-docs`
- ✅ Postman collection with auto-token scripts
- ✅ Docker + docker-compose
- ✅ Graceful shutdown (SIGTERM handling)
- ✅ Health check endpoint (`GET /health`)
- ✅ Database seed script
- ✅ Pagination + search + filtering on task list

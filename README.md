# EduERP Full Project (React + Spring Boot + MySQL)

This project is fully wired as a React frontend with a Spring Boot backend.

## Tech Stack

1. React 19 (frontend, root folder)
2. Spring Boot 3 + Spring Data JPA (backend in `backend-spring`)
3. MySQL 8 (database)

## Project Structure

1. `src/` - React app
2. `backend-spring/` - Spring Boot API
3. `backend/` - legacy Node mock backend (optional, not required for Spring flow)

## Prerequisites

1. Node.js 18+
2. Java 17+
3. Maven 3.9+
4. MySQL Server 8+

## Database Setup

Create DB if needed:

```sql
CREATE DATABASE IF NOT EXISTS eduerp_db;
```

Then set your MySQL credentials in `backend-spring/src/main/resources/application.properties`.

## Environment

Create `.env` in project root (or use existing one):

```env
REACT_APP_API_BASE=http://localhost:8081/api
```

Default frontend fallback is also `http://localhost:8081/api`.

## Run The Full Project

Terminal 1 (backend):

```bash
npm run start:backend
```

Terminal 2 (frontend):

```bash
npm install
npm run start:frontend
```

URLs:

1. Frontend: `http://localhost:3000`
2. Backend API: `http://localhost:8081/api`

## Build Checks

1. Frontend build: `npm run build:frontend`
2. Backend compile: `npm run build:backend`

## Login (Backend-Driven)

Login now uses Spring API endpoint `POST /api/auth/login`.

Demo credentials:

1. Admin: `admin@eduerp.com` / `Admin@123`
2. Teacher: `teacher@eduerp.com` / `Teacher@123`
3. Student: `student@eduerp.com` / `Student@123`
4. Administrator: `administrator@eduerp.com` / `AdminOps@123`

## Main APIs

Base URL: `http://localhost:8081/api`

1. Students: `GET/POST/PUT/DELETE /students`
2. Teachers: `GET/POST/PUT/DELETE /teachers`
3. Attendance: `GET/POST/PUT/DELETE /attendance`, `POST /attendance/scan-from-qr`
4. QR: `GET/POST/PUT/DELETE /qr-codes`
5. Marks: `GET /student-marks`, `POST /student-marks/upsert`
6. Chat: `GET /chat-history`, `POST /chat-history/send`, update/delete endpoints
7. Meta + Assistant: `GET /meta`, `POST /assistant/student-reply`, `POST /assistant/teacher-reply`

## Notes

1. Spring seeds demo data when tables are empty.
2. `spring.jpa.hibernate.ddl-auto=update` auto-updates schema.
3. For production, move credentials/secrets to environment variables.

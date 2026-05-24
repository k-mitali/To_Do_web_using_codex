# Task Management Project

A simple scalable todo app built with React, Next.js App Router, REST API routes, and MySQL.

## Features

- User register, login, logout, and session cookies
- Add, edit, complete, and delete tasks
- Per-user task storage in MySQL
- REST endpoints under `/api`
- Separate folders for app UI, API routes, database schema, shared libraries, and types

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and fill in your MySQL credentials:

```bash
cp .env.example .env
```

3. Generate a strong `JWT_SECRET`:

```bash
openssl rand -base64 32
```

4. Create the database tables:

```bash
mysql -u root -p < database/schema.sql
```

5. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## REST API

- `POST /api/auth/register` with `{ "name", "email", "password" }`
- `POST /api/auth/login` with `{ "email", "password" }`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/tasks`
- `POST /api/tasks` with `{ "title", "description" }`
- `PUT /api/tasks/:id` with `{ "title", "description", "completed" }`
- `DELETE /api/tasks/:id`

# Students API (NestJS + PostgreSQL)

## Quickstart

1) Start Postgres:

```bash
docker compose up -d
```

2) Configure env:

```bash
cp .env.example .env
```

3) Install deps and run:

```bash
npm i
npm run start:dev
```

API defaults to `http://localhost:3001`.

## Endpoints

- `GET /students`
- `GET /students/:id` (UUID)
- `POST /students`
- `PATCH /students/:id`
- `DELETE /students/:id`

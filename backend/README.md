# AMT Super App Backend

The backend is a Docker Compose microservice stack for registration, login,
leave and scholarship requests, events, attendance, notifications, member
profiles/documents, and library bookings/catalog.

## Architecture

The default local Compose file runs one API gateway on port `4000` and exposes
the services on their development ports. It does not start Nginx or a second
gateway replica. MongoDB is external and must already be reachable.

```text
Mobile app
  |
  v
API gateway :4000
  |-- /register/*      -> registration :5001
  |-- /auth/*          -> login :5002
  |-- /request/*       -> request :8000
  |-- /event/*         -> event :8001
  |-- /attendance/*    -> attendance :8002
  |-- /library/*       -> library :8003
  |-- /members/*       -> member :8004
  `-- /notification/*  -> notification :8005

Application services -> external MongoDB
Request, event, and member services -> named upload volumes
Event and attendance services -> notification service (internal HTTP API)
```

| Service | Port | Purpose |
| --- | ---: | --- |
| API gateway | 4000 | Prefix routing, JWT authentication, and admin-route checks |
| Registration | 5001 | Account creation and registration profile |
| Login | 5002 | Login, JWT issuance, and password change |
| Request | 8000 | Leave requests and pre-scholarship registrations/attachments |
| Event | 8001 | Events and existing event image files |
| Attendance | 8002 | Check-in/out, history, and admin corrections |
| Library | 8003 | Room bookings and book catalog |
| Member | 8004 | Member profiles, identity, and private documents |
| Notification | 8005 | In-app notifications, preferences, and push delivery |

Node.js services use `MONGO_URI`; FastAPI services use `MONGODB_URI` and
`MONGODB_DB_NAME`. Protected services and the gateway share the login service's
`JWT_SECRET`. Notification producers and the notification service share
`INTERNAL_API_KEY`. The local stack does not require Redis or provide MongoDB.

## Requirements and configuration

- Docker with Docker Compose, or Node.js/npm plus Python 3.12 and `uv` for
  running services directly
- A reachable MongoDB instance
- A configured shared backend environment file

From this directory, copy `.env.example` to `.env` and replace the example
values. Do not commit credentials. See [configuration](docs/CONFIGURATION.md)
for service-specific requirements and [local development](docs/LOCAL_DEVELOPMENT.md)
for non-container workflows.

## Start the local stack

Run these commands from `backend/`:

```bash
docker compose config
docker compose up --build
```

The gateway is available at `http://localhost:4000`. Compose also publishes
the individual service ports for local debugging. It uses `depends_on` for
startup ordering; that does not wait for MongoDB or guarantee that a service
is ready.

```bash
docker compose up -d --build
docker compose logs -f gateway1
docker compose logs -f request-service event-service notification-service
docker compose down
```

`docker compose down -v` also removes the named upload volumes and their
stored files.

## Run services on the host

Use the launcher and manual service commands in
[docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md). The launcher reads
`backend/.env`; it requires Bash and `uv` (or Python's `uv` module).

## Tests and dependency installation

Install production dependencies for all services with supported lockfiles:

```bash
./install-dependencies.sh
```

Run all service test suites:

```bash
./test-all.sh
```

The test script stops on the first failure. It runs `npm test` for Node.js
services and `uv sync && uv run pytest` for FastAPI services.

## API and Postman

- [API contract](docs/API_CONTRACT.md)
- [Postman collection guide](docs/postman/README.md)

The gateway's public health endpoint is `GET /health`. Registration and login
gateway routes are public; the other service prefixes require a JWT. Endpoint
details and service-specific notes are in the API contract.

## Repository layout

```text
apps/                 Gateway and eight backend services
deploy/               Separate deployment configuration
docs/                 API, configuration, local development, and test docs
docker-compose.yaml   Local Compose stack
run-all.sh            Start all services on the host
test-all.sh           Run all backend test suites
```

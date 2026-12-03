# Request Service

FastAPI service backed by MongoDB/Beanie for authenticated leave requests,
pre-scholarship registrations, and registration attachment files.

## Run locally

Requires Python 3.12, `uv`, a reachable MongoDB database, and a `JWT_SECRET`
matching the login service and API gateway.

```bash
uv sync
```

Create a local `.env` from `.env.example` and set `MONGODB_URI`,
`MONGODB_DB_NAME`, `JWT_SECRET`, and `JWT_ALGORITHM`. Then start the service:

```bash
uv run python -m uvicorn app.main:app --reload --port 8000
```

Startup connects to MongoDB and fails if the database is unavailable.

## URLs and authentication

- Direct service: `http://localhost:8000`
- Gateway prefix: `http://localhost:4000/request`
- Health: `GET /health`
- Direct OpenAPI: `http://localhost:8000/openapi.json`

The gateway removes `/request` before forwarding. All gateway requests under
`/request/*` require a JWT. The direct health endpoint is public; data and
attachment routes require an authenticated user and only return that user's
records/files.

## Routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/health` | Service health |
| POST | `/leave-requests` | Create a leave request |
| GET | `/leave-requests` | List the current user's requests; supports `status`, `skip`, `limit` |
| GET | `/leave-requests/{request_id}` | Get an owned request |
| PATCH | `/leave-requests/{request_id}` | Update a pending request |
| PATCH | `/leave-requests/{request_id}/cancel` | Cancel a pending request |
| POST | `/pre-scholarship-registrations` | Submit a registration; consent is required |
| GET | `/pre-scholarship-registrations` | List the user's registrations; supports `status`, `skip`, `limit` |
| POST | `/pre-scholarship-registrations/attachments` | Upload an authenticated user's attachment |
| GET | `/pre-scholarship-registrations/attachments/{filename}` | Download an owned attachment |

Pre-scholarship registration get-one, update, and cancel handlers are
commented out and are not active routes. Upload responses include a URL under
`/request/pre-scholarship-registrations/attachments/`; clients should send
subsequent requests through the gateway.

## Tests

```bash
uv sync
uv run pytest
```

See the [backend API contract](../../docs/API_CONTRACT.md) for gateway routing
and shared authorization behavior.

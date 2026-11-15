# Local Development

Copy the root environment template and edit the MongoDB credentials and secrets:

```bash
cp .env.example .env
```

Start every backend service without Docker:

```bash
./run-all.sh
```

The launcher exports the root `.env` to every process, starts Node services with
their actual entrypoints, and starts the FastAPI services with `uv run python -m uvicorn`.
Redis is not required; rate limiting is in-memory and notifications are delivered directly.
It stops all child processes when you press `Ctrl+C`.

To start services manually, run each command from the backend root in a separate terminal:

```bash
cd apps/api-gateway && npm ci && node server.js
cd apps/registration-service && npm ci && node index.js
cd apps/login-service && npm ci && node index.js
cd apps/attendance-service && npm ci && node server.js
cd apps/notification-service && npm ci && node server.js
cd apps/request-service && uv sync && uv run python -m uvicorn app.main:app --reload --port 8000
cd apps/event-service && uv sync && uv run python -m uvicorn app.main:app --reload --port 8001
cd apps/library-service && uv sync && uv run python -m uvicorn app.main:app --reload --port 8003
cd apps/member-service && uv sync && uv run python -m uvicorn app.main:app --reload --port 8004
```

Run service tests:

```bash
./test-all.sh

# Or run one service suite:
cd apps/api-gateway && npm test
cd apps/registration-service && npm test
cd apps/login-service && npm test
cd apps/attendance-service && npm test
cd apps/notification-service && npm test
cd apps/request-service && uv sync && uv run pytest
cd apps/event-service && uv sync && uv run pytest
cd apps/member-service && uv sync && uv run pytest
cd apps/library-service && uv sync && uv run pytest
```

For local processes, gateway service URLs must use `http://localhost:<port>` instead of Compose hostnames.

Direct endpoints:

- Gateway health: `http://localhost:4000/health`
- Request health: `http://localhost:8000/health`
- Request OpenAPI: `http://localhost:8000/openapi.json`
- Event OpenAPI: `http://localhost:8001/openapi.json`
- Attendance health: `http://localhost:8002/health`

# Event Service

FastAPI service backed by MongoDB/Beanie for event management and event image
files. Event creation and updates can publish notification events directly to
the notification service.

## Run locally

Requires Python 3.12, `uv`, a reachable MongoDB instance, and the shared JWT
settings used by the login service and gateway.

```bash
uv sync
```

Set `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, and `JWT_ALGORITHM` in a
local `.env` copied from `.env.example`. For event image URLs and notification
delivery, also configure `PUBLIC_BASE_URL`, `UPLOAD_DIR`,
`NOTIFICATION_SERVICE_URL`, and `INTERNAL_API_KEY`.

```bash
uv run python -m uvicorn app.main:app --reload --port 8001
```

- Direct API: `http://localhost:8001`
- Gateway API prefix: `http://localhost:4000/event`
- Direct OpenAPI: `http://localhost:8001/openapi.json`
- Direct image path: `http://localhost:8001/uploads/...`

The gateway strips `/event` when proxying and requires a JWT for every
`/event/*` request. Event read routes require authentication; event creation,
updates, and deletion are admin-only.

## Routes

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/events` | Admin; create an event |
| GET | `/events` | Authenticated; non-admin users see published events |
| GET | `/events/{event_id}` | Authenticated; non-admin users can view published events |
| PATCH | `/events/{event_id}` | Admin; update an event |
| DELETE | `/events/{event_id}` | Admin; delete an event and its referenced image files |
| GET | `/uploads/*` | Serve existing uploaded files |

Image upload and image-removal handlers are currently commented out and are
not API routes. Existing files are served from the upload directory; use
`UPLOAD_DIR` and the Compose `event_uploads` volume to retain them.

## Seed sample events

Configure the service's `.env`, then run:

```bash
uv run python -m app.seed_events
```

The seed command copies the bundled `assets/IMG_3255.jpg` into the upload
directory and creates or updates sample published events. It preserves
existing event photos where applicable.

## Tests

```bash
uv sync
uv run pytest
```

See the [API contract](../../docs/API_CONTRACT.md) for gateway prefixes and
the [configuration guide](../../docs/CONFIGURATION.md) for shared settings.

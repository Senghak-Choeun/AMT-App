# Library Service

FastAPI and MongoDB/Beanie service for room booking and the book catalog.
Requests use JWT bearer tokens issued by the login service.

## Run locally

```bash
uv sync
```

Set `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, and `JWT_ALGORITHM` in a
local `.env` copied from `.env.example`, then run:

```bash
uv run python -m uvicorn app.main:app --reload --port 8003
```

- Direct API base: `http://localhost:8003/api/v1`
- Gateway API base: `http://localhost:4000/library/api/v1`
- Swagger UI: `http://localhost:8003/docs`
- Health: `GET http://localhost:8003/health` (gateway: `/library/health`)

All gateway `/library/*` routes require a JWT. In route paths below, prefix
`/api/v1` for the direct service or `/library/api/v1` for the gateway.

## Routes

### Rooms

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/rooms` | Admin; create a room |
| PATCH | `/rooms/{room_id}` | Admin; update or deactivate a room |
| DELETE | `/rooms/{room_id}` | Admin; delete only when there is no booking history |
| GET | `/rooms` | Authenticated; list rooms with optional `q`, `min_capacity`, `amenity`, `skip`, and `limit` |
| GET | `/rooms/{room_id}` | Authenticated; get visible room details |
| GET | `/rooms/{room_id}/availability` | Authenticated; list approved busy slots for `start` and `end` |

Users see active rooms; admins can also list inactive rooms.

### Bookings

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/bookings` | Authenticated; request a room booking |
| GET | `/bookings/me` | Authenticated; list own bookings with optional `status` and `upcoming` |
| GET | `/bookings/{booking_id}` | Owner or admin; get a booking |
| POST | `/bookings/{booking_id}/cancel` | Owner or admin; cancel an eligible booking |
| GET | `/bookings` | Admin; search booking history |
| POST | `/bookings/{booking_id}/approve` | Admin; approve a pending booking |
| POST | `/bookings/{booking_id}/reject` | Admin; reject a pending booking |

### Books

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/books` | Admin; add a catalog item |
| PATCH | `/books/{book_id}` | Admin; update a catalog item |
| DELETE | `/books/{book_id}` | Admin; remove a catalog item |
| GET | `/books` | Authenticated; browse with optional `q`, `category`, `skip`, and `limit` |
| GET | `/books/{book_id}` | Authenticated; get catalog item details |

List endpoints return `X-Total-Count`.

## Booking behavior

- Status transitions are `pending` to `approved` or `rejected`; pending or
  approved bookings can be cancelled before they start.
- `REQUIRE_BOOKING_APPROVAL` defaults to `true`. If set to `false`, an
  available booking is approved immediately.
- Only approved bookings reserve a room. Pending requests may overlap until
  one is approved.
- Bookings must start in the future, last at least `MIN_BOOKING_MINUTES`
  (default 30) and at most `MAX_BOOKING_HOURS` (default 4), and fit the room.
- A user cannot create overlapping pending or approved bookings.
- Times are stored in UTC. End times are exclusive, so back-to-back bookings
  are allowed.
- Approval checks for overlaps before and after writing to avoid retaining
  double-approved slots during a concurrent approval.

## Seed rooms, tests, and Docker

To seed the ten meeting rooms used by the app, configure backend MongoDB
settings and run from this service directory:

```bash
uv run python scripts/seed_meeting_rooms.py
```

The seed is idempotent and does not overwrite existing room names.

```bash
uv run pytest
MONGODB_TEST_URI=mongodb://localhost:27017 uv run pytest
```

The second command also enables database-backed tests, which use the
`library_service_test` database.

```bash
docker build -t library-service .
docker run -p 8003:8003 --env-file .env library-service
```

See the [API contract](../../docs/API_CONTRACT.md) for gateway routing and
authorization.

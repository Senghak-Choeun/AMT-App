# Member Service

FastAPI and MongoDB/Beanie service for member profiles, identity information,
and private member documents. It verifies JWT bearer tokens issued by the
login service.

## Run locally

```bash
uv sync
```

Set `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, and `JWT_ALGORITHM` in a
local `.env` copied from `.env.example`, then run:

```bash
uv run python -m uvicorn app.main:app --reload --port 8004
```

- Direct API base: `http://localhost:8004/api/v1`
- Gateway API base: `http://localhost:4000/members/api/v1`
- Swagger UI: `http://localhost:8004/docs`
- Health: `GET http://localhost:8004/health` (gateway: `/members/health`)

All gateway `/members/*` routes require a JWT. In route paths below, prefix
`/api/v1` to the direct paths, or `/members/api/v1` to use the gateway.

## Routes

| Method | Path | Access and behavior |
| --- | --- | --- |
| GET | `/members/me` | Authenticated; get or lazily create own profile |
| PATCH | `/members/me` | Authenticated; update profile fields |
| POST | `/members/me/identity` | Authenticated; submit identity details and uploaded identity-document IDs |
| PATCH | `/members/{user_id}/identity-review` | Admin; review a profile whose identity status is `pending` |
| GET | `/members` | Admin; list profiles with optional `q`, `role`, `skip`, and `limit` |
| GET | `/members/{user_id}` | Admin or matching user; get a profile |
| POST | `/members/me/documents` | Authenticated; upload a document as multipart form data |
| GET | `/members/me/documents` | Authenticated; list own documents, newest first |
| GET | `/members/me/documents/{document_id}/download` | Authenticated; download own document |
| GET | `/members/{user_id}/documents` | Admin or matching user; list documents |
| GET | `/members/{user_id}/documents/{document_id}/download` | Admin or matching user; download a document |

Profile updates accept fields including `full_name`, `phone`, `address`,
`date_of_birth`, `date_of_birth_address`, `current_address`, and
`profile_image`. Verified identity name and phone cannot be changed through
the general profile update endpoint.

Document upload fields are `file`, `title`, `doc_type`, `description`, and
`document_date`. Supported file types are PDF, JPEG, PNG, and WEBP (maximum
5 MB). Files are not served from a public static directory; download routes check ownership.
There are no document edit or delete endpoints. List endpoints include
`X-Total-Count`.

Profiles are created from JWT claims on first use, so the admin listing only
includes users who have accessed this service. The identity submission
handler currently sets the profile's identity status to `verified`; the admin
review route accepts only profiles whose status is `pending`.

## Tests

```bash
uv run pytest
```

Database-backed tests use the throwaway `member_service_test` database when
`MONGODB_TEST_URI` is set:

```bash
MONGODB_TEST_URI=mongodb://localhost:27017 uv run pytest
```

For Docker, mount a volume at `/backend/uploads` to retain documents across
container replacement. See the [API contract](../../docs/API_CONTRACT.md) for
gateway routing details.

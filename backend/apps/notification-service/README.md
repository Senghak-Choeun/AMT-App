# Notification Service

Express service that stores in-app notifications in MongoDB, maintains
per-user read/hide state and preferences, and sends push notifications through
the Expo Push Service.

## Configuration and start

Copy `.env.example` to `.env` and set `MONGO_URI`, `JWT_SECRET`, and
`INTERNAL_API_KEY`. The JWT secret must match the login service. Start the
service with:

```bash
npm install
npm start
```

- Direct service URL: `http://localhost:8005`
- Gateway prefix: `http://localhost:4000/notification`
- Health: `GET /health` (gateway: `/notification/health`)

## User routes

Every user route requires `Authorization: Bearer <token>`. Through the
gateway, prefix each route below with `/notification`.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/health` | Service health |
| GET | `/api/v1/notifications` | List notifications; optional `skip`, `limit`, `read`, `type`, and `since` |
| GET | `/api/v1/notifications/unread-count` | Get unread count |
| GET | `/api/v1/notifications/{id}` | Get an accessible notification |
| PATCH | `/api/v1/notifications/{id}/read` | Mark one notification as read |
| PATCH | `/api/v1/notifications/read-all` | Mark all accessible notifications as read |
| DELETE | `/api/v1/notifications/{id}` | Hide a notification for the current user |
| GET | `/api/v1/notification-preferences/me` | Get in-app notification preferences |
| PATCH | `/api/v1/notification-preferences/me` | Update `inAppEnabled` and/or `mutedTypes` |
| POST | `/api/v1/push-tokens` | Register the user's Expo push token |
| DELETE | `/api/v1/push-tokens` | Remove the user's Expo push token |

Notification documents are shared; `NotificationReceipt` records keep each
recipient's `readAt` and `deletedAt` state separate. Hiding a notification
does not delete it for other recipients.

## Internal event delivery

The service accepts direct internal HTTP requests at
`POST /api/v1/internal/events`. Producers must send the matching
`x-internal-api-key` and an event with `event_id`, a supported `type`, and
either `recipient_id` or `recipient_role`. Supported types are
`request.approved`, `request.rejected`, `attendance.absent`,
`attendance.corrected`, `event.published`, and `event.updated`.

Events are stored and delivered directly; this service does not use a Redis
queue. Event and attendance services call the internal endpoint with a
three-second timeout. A completed source-service write is not rolled back if
notification delivery fails, so this path does not provide guaranteed
retries. Duplicate event/recipient records are ignored.

Push delivery uses registered Expo tokens for matching users or roles and
respects in-app preferences and muted types. Configure push credentials for
the Expo project and request notification permission on a supported device.

## Seed data and tests

```bash
npm run seed
npm test
```

The seed inserts sample role-targeted notifications and can send pushes to
eligible registered devices.

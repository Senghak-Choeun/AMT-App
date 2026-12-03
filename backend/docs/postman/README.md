# Backend API testing with Postman

The collection exercises the gateway APIs for authentication, requests,
events, attendance, notifications, members, and library services.

## Import and configure

1. Start the local backend from `backend/` with `docker compose up --build`.
   The current Compose stack exposes one gateway at `http://localhost:4000`.
2. Import `OMS-Backend.postman_collection.json` and
   `OMS-local.postman_environment.json`, then select **OMS local gateway**.
3. Set `gatewayUrl` to `http://localhost:4000`. Set the user password and
   credentials for an existing local/test admin account. Replace the sample
   credentials in the environment; never use them against a production
   service.
4. Run requests in folder order, starting with **02 - Registration and
   login**. The registration request makes a unique user email for each run;
   the login request saves the JWT as `userToken`. The admin login request
   requires a pre-existing admin account and saves `adminToken`.

The collection also contains **01 - Load balancer and Gateway health**.
That folder assumes two gateway instances and a load balancer, which are not
started by the current local `docker-compose.yaml`; skip it for the default
local stack.

## Recommended flow

1. **02 - Registration and login**: register and sign in as a user; sign in
   as an admin when admin requests are needed.
2. **03 - Leave requests**: create, list, update, and cancel a leave request;
   submit and list a pre-scholarship registration.
3. **04 - Events**: use the admin token for writes and a user token for user
   reads. The folder also checks for an event publication notification.
4. **05 - Attendance**: check in, check out, list records, and use the admin
   token for corrections.
5. **06 - Notifications**: list and read notifications and update preferences.
6. **07 - Members**: read/update a profile, upload documents, submit identity,
   and use admin routes for member search and identity review.
7. **08 - Library**: exercise room management, booking decisions, and the
   book catalog. Bookings create history, so a room with booking history
   cannot be deleted.

Requests save IDs and tokens into the selected Postman environment for later
requests. Follow the collection's saved dependencies and use matching user or
admin credentials. The backend's full route and authorization reference is
the [API contract](../API_CONTRACT.md).

## Member document upload

The collection export cannot include the PDF fixture itself. After importing,
open the **Upload my document** request and select
`backend/docs/postman/fixtures/member-test-document.pdf` for its `file`
form-data field. Select a file again if Postman loses the path after import.

## Notes

- The gateway exposes `GET /health` at `http://localhost:4000/health`.
- Registration and login are public gateway routes; `/register/me` requires a
  bearer token at the registration service.
  `/request`, `/event`, `/attendance`, `/notification`, `/members`, and
  `/library` routes require JWTs.
- Notification events are delivered directly from event and attendance
  services; the local backend does not require Redis.
- The identity submission handler currently sets the profile status to
  `verified`, while the admin review endpoint only accepts `pending` profiles.
  An identity-review request after submission can therefore return `409`.
- Public registration currently accepts `role: "admin"` to create an
  administrator. Keep this stack and any such test account isolated from
  untrusted networks.

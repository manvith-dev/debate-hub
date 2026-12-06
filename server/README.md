# Backend API Documentation

## Base URL

http://localhost:5000/api

## Authentication Endpoints

| Method | Endpoint       | Authentication |
| ------ | -------------- | -------------- |
| GET    | /health        | None           |
| POST   | /auth/register | None           |
| POST   | /auth/login    | None           |
| POST   | /auth/logout   | Refresh cookie |
| POST   | /auth/refresh  | Refresh cookie |
| GET    | /auth/me       | Bearer token   |

## Register

POST /auth/register

Request body:

```json
{
  "name": "Test User",
  "username": "testuser",
  "email": "test@example.com",
  "password": "TestPassword123"
}
```

Validation:

- name: 2-50 characters
- username: 3-20 characters, letters, numbers and underscores
- email: valid and unique
- password: minimum 8 characters, maximum 72 bytes
- All fields are required.

Response (201):

```json
{
  "success": true,
  "message": "Registration successful",
  "data": { "...": "User object" }
}
```

Registration does not automatically log the user in.

## Login

POST /auth/login

Request body:

```json
{
  "email": "test@example.com",
  "password": "TestPassword123"
}
```

Response (200):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "...": "User object" },
    "accessToken": "JWT_TOKEN"
  }
}
```

Also sets an HttpOnly refreshToken cookie.

## Get Current User

GET /auth/me

Header:

```
Authorization: Bearer <accessToken>
```

Response (200):

```json
{
  "success": true,
  "data": { "...": "User object" }
}
```

## Refresh Token

POST /auth/refresh

No request body or Authorization header required.
Requires the refresh cookie.

Response (200):

```json
{
  "success": true,
  "data": {
    "user": { "...": "User object" },
    "accessToken": "NEW_JWT_TOKEN"
  }
}
```

The refresh cookie is automatically rotated.

## Logout

POST /auth/logout

No request body or Authorization header required.
Requires the latest refresh cookie to revoke the session.

Response (200):

```json
{
  "success": true,
  "message": "Logout successful"
}
```

## User Object

```typescript
interface User {
  _id: string;
  name: string;
  username: string;
  email: string;
  avatar: string | null;
  role: "user" | "admin";
  createdAt: string;
  updatedAt: string;
}
```

## Error Response

```json
{
  "success": false,
  "message": "Error message"
}
```

Validation errors additionally contain:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

Status codes:

- 400: Validation error
- 401: Unauthorized or invalid credentials
- 403: Origin not allowed
- 404: Not found
- 409: Duplicate email or username
- 429: Too many requests
- 500: Internal server error

## Frontend Integration Requirements

- React, TypeScript, shadcn/ui and Tailwind CSS.
- Use Axios with the following configuration:

```typescript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});
```

- Store access tokens in memory using AuthContext.
- Access tokens expire after 15 minutes.
- Refresh tokens expire after 7 days and are stored in
  HttpOnly cookies managed by the browser.
- Call /auth/refresh on application startup to restore
  the session before resolving protected routes.
- On an expired access token, refresh and retry the
  original request once.
- Prevent concurrent refresh requests and infinite
  retry loops.
- If refresh returns 401, clear authentication state.
- On successful logout, clear user state, access token
  and user-specific cached data.
- Never store refresh tokens in localStorage.
- Display backend error messages and field validation
  errors in the UI.

## Required Authentication UI

- Login page
- Registration page
- Protected routes
- Authentication loading state
- User profile dropdown with logout
- AuthContext and useAuth hook

## Debate Management

All endpoints are relative to VITE_API_URL
(http://localhost:5000/api).

| Method | Endpoint               | Auth    |
| ------ | ---------------------- | ------- |
| GET    | /debates               | None    |
| GET    | /debates/:id           | None    |
| GET    | /debates/daily         | None    |
| GET    | /debates/daily/history | None    |
| POST   | /debates               | Bearer  |
| PATCH  | /debates/:id           | Creator |
| DELETE | /debates/:id           | Creator |

### Debate Types

```typescript
type DebateType = "community" | "daily";

type DebateStatus = "scheduled" | "open" | "voting" | "completed";

type DebateCategory =
  | "technology"
  | "education"
  | "society"
  | "politics"
  | "environment"
  | "ethics"
  | "economics"
  | "science"
  | "other";

interface Debate {
  _id: string;
  title: string;
  description: string;
  category: DebateCategory;
  type: DebateType;
  creatorId: string | null;
  status: DebateStatus;
  rules: string[];
  startsAt: string;
  votingStartsAt: string;
  endsAt: string;
  dailyDate: string | null;
  createdAt: string;
  updatedAt: string;
}
```

### Create Debate

POST /debates

Requires Bearer access token.

```typescript
interface CreateDebateInput {
  title: string;
  description: string;
  category: DebateCategory;
  rules?: string[];
  startsAt?: string;
  votingStartsAt: string;
  endsAt: string;
}
```

Validation:

- title: 10-150 characters
- description: 20-2000 characters
- rules: maximum 10, each maximum 300 characters
- Dates must be ISO 8601 with a timezone.
- Omit startsAt to begin immediately.
- Provided startsAt must be in the future.
- startsAt < votingStartsAt < endsAt.

Returns (201):
{ success: true, message: string, data: Debate }

### List Debates

GET /debates

Optional query parameters:

- search: string
- category: DebateCategory
- type: community | daily
- status: DebateStatus
- sort: newest | endingSoon
- page: number (default 1)
- limit: number (default 10, max 50)

newest sorts by latest startsAt.

Response:

```typescript
interface DebateListResponse {
  success: true;
  data: {
    debates: Debate[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}
```

### Get Debate

GET /debates/:id

Returns:
{ success: true, data: Debate }

### Update Debate

PATCH /debates/:id

Only the creator of a scheduled community debate
can update it.

Optional body fields:

- title
- description
- category
- rules

Returns:
{ success: true, message: string, data: Debate }

### Delete Debate

DELETE /debates/:id

Only the creator of a scheduled community debate
can delete it.

Returns:
{ success: true, message: string }

### Daily Debate

GET /debates/daily

Returns:
{ success: true, data: Debate }

One debate per day, starting at midnight IST.
Discussion lasts 20 hours, final voting lasts 4 hours.

Future daily topics are hidden from public endpoints.

### Daily Debate History

GET /debates/daily/history

Returns DebateListResponse.
Only completed Daily Debates are included.

### Frontend Requirements

- Dashboard with featured Daily Debate and countdown.
- Explore page with search, filters and pagination.
- Create Debate form.
- Debate Details / Arena page.
- Daily Debate archive.
- Status badges for all four debate states.
- Edit and delete controls only for the creator of
  scheduled community debates.
- Convert local date-time inputs to ISO timestamps.
- Display backend validation errors.

The backend calculates debate status automatically.
Arguments, participation, voting, results and reputation
will be implemented in subsequent phases.

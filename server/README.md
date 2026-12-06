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

## Participation and Arguments

All endpoints are relative to VITE_API_URL.

| Method | Endpoint                    | Auth   |
| ------ | --------------------------- | ------ |
| POST   | /debates/:id/join           | Bearer |
| POST   | /debates/:id/leave          | Bearer |
| GET    | /debates/:id/participation  | Bearer |
| GET    | /debates/:id/participants   | None   |
| GET    | /debates/:id/arguments      | None   |
| POST   | /debates/:id/arguments      | Bearer |
| GET    | /debates/:id/arguments/tree | None   |
| GET    | /debates/:id/stats          | None   |
| GET    | /arguments/:id              | None   |
| GET    | /arguments/:id/replies      | None   |
| PATCH  | /arguments/:id              | Author |
| DELETE | /arguments/:id              | Author |

### Types

```typescript
type Stance = "for" | "against";
type Relation = "support" | "challenge";

interface PublicUser {
  _id: string;
  name: string;
  username: string;
  avatar: string | null;
}

interface Participant {
  _id: string;
  debateId: string;
  userId: string;
  stance: Stance;
  hasContributed: boolean;
  joinedAt: string;
  user?: PublicUser | null;
}

interface Argument {
  _id: string;
  debateId: string;
  authorId: string;
  author: PublicUser | null;
  parentId: string | null;
  stance: Stance;
  relation: Relation;
  title: string;
  content: string;
  sources: string[];
  depth: number;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ArgumentNode extends Argument {
  children: ArgumentNode[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
```

### Participation

POST /debates/:id/join

Body:
{ stance: "for" | "against" }

Response:
{ success: true, message: string, data: Participant }

POST /debates/:id/leave

No body.

Response:
{ success: true, message: string }

GET /debates/:id/participation

Response:
{ success: true, data: Participant | null }

GET /debates/:id/participants

Response:
{
success: true,
data: {
participants: Participant[],
pagination: Pagination
}
}

Users can only join or leave open debates.
To change sides, leave and rejoin.
Users cannot leave after submitting an argument.

### Create Argument

POST /debates/:id/arguments

```typescript
interface CreateArgumentInput {
  title: string;
  content: string;
  sources?: string[];
  parentId?: string | null;
  relation?: Relation;
}
```

- title: 5-150 characters
- content: 20-5000 characters
- sources: maximum 5 HTTP/HTTPS URLs
- Omit parentId for a top-level argument.
- Omit relation for top-level arguments.
- Replies require parentId and relation.
- Backend derives stance from participation.
- Maximum nesting depth is 12.
- User must have joined an open debate.

Response (201):
{ success: true, message: string, data: Argument }

### Get Arguments

GET /debates/:id/arguments
GET /arguments/:id/replies

Response:
{
success: true,
data: {
arguments: Argument[],
pagination: Pagination
}
}

GET /arguments/:id

Response:
{ success: true, data: Argument }

Participant, argument and reply lists support
page and limit query parameters.
Defaults: page=1, limit=10, maximum limit=50.

### Argument Tree

GET /debates/:id/arguments/tree

Response:
{ success: true, data: ArgumentNode[] }

Returns top-level arguments with recursively nested
children. For trees exceeding 1000 arguments, use
the paginated argument endpoints instead.

Stance represents the author's position on the debate.
Relation represents support or challenge of the parent.
These are independent for replies.

### Update Argument

PATCH /arguments/:id

Optional body fields:

- title
- content
- sources

Response:
{ success: true, message: string, data: Argument }

### Delete Argument

DELETE /arguments/:id

No body.

Response:
{ success: true, message: string }

Only authors can edit or delete arguments.
Debate must be open.
Arguments with replies cannot be edited or deleted.

### Debate Statistics

GET /debates/:id/stats

Response:

```json
{
  "success": true,
  "data": {
    "participants": {
      "total": 12,
      "for": 7,
      "against": 5
    },
    "arguments": {
      "total": 20,
      "for": 12,
      "against": 8
    }
  }
}
```

### Required Frontend Components

- Debate Arena
- Join debate / side selection dialog
- Participant list
- Argument cards with author information
- Top-level argument submission form
- Support and Challenge buttons
- Nested argument tree
- Evidence links
- Edit/delete controls for eligible arguments
- Participant and argument statistics

Node colours should indicate overall stance.
Relationship labels or edge colours should indicate
support or challenge of the immediate parent.

Disable participation and argument mutations
when the debate is not open.

Voting and reputation are not implemented yet.

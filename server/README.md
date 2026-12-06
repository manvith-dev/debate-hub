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

## Voting and Results

All endpoints are relative to VITE_API_URL.

| Method | Endpoint                    | Auth   |
| ------ | --------------------------- | ------ |
| POST   | /arguments/:id/vote         | Bearer |
| POST   | /debates/:id/vote           | Bearer |
| GET    | /debates/:id/my-votes       | Bearer |
| GET    | /debates/:id/argument-votes | None   |
| GET    | /debates/:id/results        | None   |

### Types

```typescript
type Opinion = "for" | "against" | "undecided";
type VotePhase = "initial" | "final";
type ArgumentVoteValue = "helpful" | "unhelpful";

type DebateWinner = "for" | "against" | "draw" | "inconclusive";

interface OpinionCounts {
  for: number;
  against: number;
  undecided: number;
  total: number;
}

interface ArgumentVoteCount {
  argumentId: string;
  helpful: number;
  unhelpful: number;
  total: number;
  score: number;
}
```

Argument objects now additionally contain:

```typescript
hasVotes: boolean;
```

### Argument Voting

POST /arguments/:id/vote

Body:
{ value: "helpful" | "unhelpful" }

Response:
{
success: true,
message: string,
data: {
argumentId: string,
value: ArgumentVoteValue
}
}

- Only available during the open phase.
- Users cannot vote on their own arguments.
- One vote per user per argument.
- Subsequent requests update the existing vote.
- Arguments with votes or replies cannot be edited
  or deleted.
- Users do not need to join the debate to vote.

### Debate Voting

POST /debates/:id/vote

Body:
{
phase: "initial" | "final",
choice: "for" | "against" | "undecided"
}

Response:
{
success: true,
message: string,
data: {
phase: VotePhase,
choice: Opinion
}
}

- Initial opinions are submitted during open phase.
- Final opinions are submitted during voting phase.
- One opinion per user per phase.
- Submitted opinions cannot be changed.
- Participants and spectators can both vote.
- An initial opinion is not required for final voting.

### Get Current User Votes

GET /debates/:id/my-votes

Response:

```typescript
{
  success: true;
  data: {
    initial: Opinion | null;
    final: Opinion | null;
    argumentVotes: {
      argumentId: string;
      value: ArgumentVoteValue;
    }
    [];
  }
}
```

Use this endpoint to restore selected voting buttons
and determine whether the user has already voted.

### Argument Vote Counts

GET /debates/:id/argument-votes

Response:
{ success: true, data: ArgumentVoteCount[] }

Score = helpful - unhelpful.

Arguments missing from the response have zero votes.

### Debate Results

GET /debates/:id/results

Only available after the debate is completed.

Response:

```typescript
interface DebateResult {
  debateId: string;
  title: string;
  endedAt: string;

  winner: DebateWinner;
  minimumDecisiveVotes: number;
  decisiveVotes: number;

  initial: OpinionCounts;
  final: OpinionCounts;

  opinionShift: {
    matchedVoters: number;
    changedOpinions: number;
    changedPercentage: number | null;

    initial: OpinionCounts;
    final: OpinionCounts;

    percentagePointChange: {
      for: number | null;
      against: number | null;
      undecided: number | null;
    };

    mostPersuasiveSide: "for" | "against" | null;

    transitions: Record<Opinion, Record<Opinion, number>>;
  };

  bestArgument:
    | (ArgumentVoteCount & {
        title: string;
        stance: "for" | "against";
        authorId: string;
        author: PublicUser | null;
      })
    | null;
}
```

Returns:
{ success: true, data: DebateResult }

### Result Rules

- Winner is determined by final decisive votes.
- Undecided votes do not determine the winning side.
- Fewer than 3 decisive votes = inconclusive.
- Equal decisive votes = draw, if minimum is met.
- Opinion shift uses only users who voted in both phases.
- A null persuasion metric means insufficient matched
  data or no uniquely positive opinion shift, as applicable.
- Best argument requires at least 2 helpful votes
  and a positive net score.

### Frontend Requirements

- Helpful/unhelpful buttons on argument cards.
- Initial opinion poll during open phase.
- Final opinion poll during voting phase.
- Restore user's votes using /my-votes.
- Fetch argument vote counts and map by argumentId.
- Hide edit/delete controls when hasVotes is true
  or replyCount > 0.
- Disable argument mutations and argument voting
  outside the open phase.
- Disable repeated initial/final opinion submissions.
- Results page with winner, initial/final distributions,
  opinion shift analytics and best argument.
- Handle draw, inconclusive and empty result states.
- Do not display null analytics as zero.

Reputation points and leaderboard are not implemented yet.

## Reputation, Leaderboard and Profiles

All endpoints are relative to VITE_API_URL.

| Method | Endpoint             | Auth   |
| ------ | -------------------- | ------ |
| GET    | /leaderboard         | None   |
| GET    | /users/:username     | None   |
| GET    | /users/me            | Bearer |
| PATCH  | /users/me            | Bearer |
| GET    | /users/me/reputation | Bearer |
| GET    | /users/me/points     | Bearer |

### Reputation Rules

- Helpful argument vote: +2 points.
- Unhelpful argument vote: -1 point.
- Minimum points per argument: 0.
- Best argument: +15 points.
- Qualifying Daily Debate participation: +5 points.
- Daily bonus requires at least one helpful vote
  and positive net helpfulness on an argument.
- Daily bonus is awarded once per user per debate.
- Joining the winning side does not award points.
- Rewards are distributed after the debate ends.
- Finalization is automatic and duplicate-safe.
- Rankings may update shortly after completion.

### Types

```typescript
type PointReason = "argument_quality" | "best_argument" | "daily_participation";

interface Reputation {
  total: number;
  breakdown: Record<PointReason, number>;
  bestArguments: number;
}

interface LeaderboardEntry {
  rank: number;
  points: number;
  user: PublicUser;
}

interface PointTransaction {
  _id: string;
  userId: string;
  debateId: string;
  argumentId: string | null;
  reason: PointReason;
  points: number;
  dailyDate: string | null;
  earnedAt: string;
  awardedAt: string;
}

interface Streak {
  current: number;
  longest: number;
  totalDays: number;
  lastDate: string | null;
}

interface Profile {
  user: PublicUser & {
    createdAt: string;
  };

  reputation: Reputation;

  statistics: {
    debatesJoined: number;
    argumentsSubmitted: number;
    bestArguments: number;
  };

  streak: Streak;

  recentDebates: {
    _id: string;
    title: string;
    category: DebateCategory;
    type: DebateType;
    status: DebateStatus;
    stance: Stance;
    joinedAt: string;
  }[];
}
```

### Leaderboard

GET /leaderboard

Optional query parameters:

- period: weekly | monthly | all (default all)
- page: number (default 1)
- limit: number (default 10, max 50)

Weekly = rolling 7 days.
Monthly = rolling 30 days.

Response:
{
success: true,
data: {
period: string,
leaderboard: LeaderboardEntry[],
pagination: Pagination
}
}

Users with zero earned reputation are omitted.

### Public Profile

GET /users/:username

Response:
{ success: true, data: Profile }

### My Profile

GET /users/me

Response:
{ success: true, data: Profile }

### Update Profile

PATCH /users/me

Optional body fields:
{
name?: string,
avatar?: string | null
}

Name: 2-50 characters.
Avatar: HTTP/HTTPS URL or null.

Response:
{
success: true,
message: string,
data: PublicUser & { createdAt: string }
}

### My Reputation

GET /users/me/reputation

Response:
{ success: true, data: Reputation }

### Point History

GET /users/me/points

Supports page and limit.

Response:
{
success: true,
data: {
transactions: PointTransaction[],
pagination: Pagination
}
}

### Frontend Requirements

- Leaderboard page with weekly, monthly and all-time tabs.
- Public profile page.
- Authenticated user's profile.
- Reputation breakdown and transaction history.
- Daily Debate streak indicators.
- Profile editing form.
- Links to user profiles from argument author names.
- Links to debates from point transaction history.
- Handle empty leaderboard and zero reputation states.
- Refresh profile and leaderboard queries after
  viewing completed debate results.

## Real-Time Updates

Socket.IO connects to VITE_SOCKET_URL.

### Client Events

- debate:join(debateId, callback)
- debate:leave(debateId)

Join acknowledgement:
{ success: boolean, message?: string }

Socket subscriptions do not require authentication.
Joining a socket room does not join the actual debate.

### Server Events

Event: debate:changed

```typescript
interface DebateChangeEvent {
  debateId: string;
  type: "arguments" | "participants" | "argument-votes" | "results";
}
```

Event: reputation:changed

```typescript
{
  debateId: string;
}
```

### Frontend Integration

- Maintain one shared Socket.IO connection.
- Subscribe when entering a debate page.
- Unsubscribe when leaving the page.
- Resubscribe after reconnecting.
- Invalidate relevant TanStack Query caches
  when receiving events.
- Refetch data after reconnection.
- Use periodic polling for lifecycle transitions.
- Continue using REST APIs for all mutations.

## Moderation

| Method | Endpoint              | Auth   |
| ------ | --------------------- | ------ |
| POST   | /arguments/:id/report | Bearer |
| GET    | /admin/reports        | Admin  |
| PATCH  | /admin/reports/:id    | Admin  |

### Report Argument

POST /arguments/:id/report

Body:

```typescript
{
  reason:
    | "harassment"
    | "hate_speech"
    | "spam"
    | "misinformation"
    | "off_topic"
    | "other";
  description?: string;
}
```

Response (201):
{
success: true,
message: string,
data: {
\_id: string,
status: "pending"
}
}

Users cannot report their own arguments.
One report per user per argument.

### List Reports

GET /admin/reports

Query:

- status: pending | reviewed | dismissed
- page
- limit

Response:
{
success: true,
data: {
reports: Report[],
pagination: Pagination
}
}

### Review Report

PATCH /admin/reports/:id

Body:
{
status: "reviewed" | "dismissed",
note: string
}

Response:
{ success: true, message: string, data: Report }

Only administrators can list and review reports.
Only pending reports can be reviewed.

Reports preserve an argument snapshot.
Reviewing a report does not delete the argument
or modify its votes or reputation.

## Security and Production

### Rate Limits

- General API: 300 requests/minute per IP.
- Failed login: 15 attempts/15 minutes per IP.
- Registration: 10 requests/hour per IP.
- Reports: 10 requests/15 minutes per IP.

Rate-limited requests return HTTP 429.

### Health Check

GET /health

Response:
{
success: boolean,
data: {
status: "healthy" | "unavailable",
database: "connected" | "disconnected",
uptime: number
}
}

HTTP 200 when healthy.
HTTP 503 when database is disconnected.

### Commands

```bash
npm run dev
npm run build
npm start
npm run seed:daily
```

### Database Requirements

MongoDB Atlas or a replica-set deployment
is required for transaction support.

### Background Processing

The reputation worker processes completed
debates on startup and every 60 seconds.

Rewards are distributed atomically and
cannot be awarded twice by normal finalization.

### Shutdown

The backend handles SIGINT and SIGTERM,
stops the reputation worker, closes Socket.IO
and disconnects MongoDB.

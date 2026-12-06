# Debate Hub

A full-stack debate platform that enables structured discussions
through hierarchical argument trees, supporting arguments,
counterarguments and community voting.

The platform measures changes in audience opinions and rewards
meaningful contributions through a reputation system,
leaderboards and Daily Debates.

## Features

- User authentication and session management
- Community debates
- Daily Debates and debate archive
- Debate participation and stance selection
- Hierarchical argument trees
- Supporting arguments and counterarguments
- Evidence and source links
- Helpful and unhelpful argument voting
- Initial and final audience opinion polls
- Debate results and opinion shift analytics
- Best argument selection
- Contribution-based reputation system
- Weekly, monthly and all-time leaderboards
- Public user profiles and statistics
- Daily Debate participation streaks
- Real-time updates using Socket.IO
- Argument reporting and administrative review

## Debate Lifecycle

| Status    | Available Actions                       |
| --------- | --------------------------------------- |
| Scheduled | View debate details                     |
| Open      | Join, argue, reply and submit votes     |
| Voting    | Read arguments and submit final opinion |
| Completed | View results and reputation rewards     |

Debate status is calculated automatically from its timestamps.

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- React Router
- TanStack Query
- Axios
- Socket.IO Client

### Backend

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JWT Authentication
- Socket.IO
- Zod

## Project Structure

The following represents the intended project architecture.
Directories will be created as their respective features are implemented.

```text
debate-hub/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── common/
│   │   │   └── layout/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── debates/
│   │   │   ├── arguments/
│   │   │   ├── voting/
│   │   │   ├── profile/
│   │   │   └── leaderboard/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── routes/
│   │   ├── lib/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── .env.example
│   ├── components.json
│   ├── package.json
│   └── vite.config.ts
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── sockets/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Git
- MongoDB (Local or Atlas)

### Installation

Clone the repository:

```bash
git clone https://github.com/manvith-dev/debate-hub.git
cd debate-hub
```

Install dependencies:

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### Environment Variables

Create a `.env` file in both the `client` and `server`
directories using their respective `.env.example` files.

Never commit actual environment variables or secrets.

### Initialize Daily Debates

Seed the database with Daily Debate topics:

````bash
npm run seed:daily --prefix server

### Development

Run both the frontend and backend:

```bash
npm run dev
````

Run the frontend independently:

```bash
npm run dev:client
```

Run the backend independently:

```bash
npm run dev:server
```

### Local URLs

| Service      | URL                              |
| ------------ | -------------------------------- |
| Frontend     | http://localhost:5173            |
| Backend      | http://localhost:5000            |
| Health Check | http://localhost:5000/api/health |

## Development Guidelines

- Follow the defined folder structure.
- Keep business logic inside services.
- Keep controllers focused on requests and responses.
- Use middleware for authentication and authorization.
- Reuse shadcn/ui components wherever possible.
- Create separate branches for individual features.
- Never commit credentials or secrets.
- Use meaningful commit messages.

### Frontend Guidelines

- Use TanStack Query for server state.
- Use React Context for authentication.
- Use the shared Axios instance for API requests.
- Keep API calls separate from UI components.
- Reuse shadcn/ui components.
- Implement loading, error and empty states.
- Respect debate lifecycle restrictions.
- Use Socket.IO events to invalidate query caches.
- Keep REST APIs as the source of truth.
- Do not hardcode API URLs.
- Avoid using mock data once the corresponding API is available.
- Render user-generated content safely as text.

## Frontend Development Roadmap

### Phase 1: Foundation

- [ ] Application layout and navigation
- [ ] Theme configuration
- [ ] Axios API client
- [ ] TanStack Query configuration
- [ ] Authentication context
- [ ] Protected routes
- [ ] Login and registration pages

### Phase 2: Debate Management

- [ ] Dashboard
- [ ] Explore debates
- [ ] Search, filtering and pagination
- [ ] Create and edit debates
- [ ] Debate details
- [ ] Daily Debate
- [ ] Daily Debate archive

### Phase 3: Debate Arena

- [ ] Participation and stance selection
- [ ] Argument cards
- [ ] Argument submission form
- [ ] Support and challenge actions
- [ ] Nested discussion view
- [ ] Interactive argument tree
- [ ] Evidence links
- [ ] Participant statistics

### Phase 4: Voting and Results

- [ ] Initial opinion dialog
- [ ] Helpful/unhelpful voting
- [ ] Final opinion dialog
- [ ] Debate results page
- [ ] Opinion shift visualization
- [ ] Best argument display

### Phase 5: Reputation and Profiles

- [ ] Leaderboard
- [ ] Public user profiles
- [ ] Personal profile
- [ ] Reputation history
- [ ] Daily Debate streak
- [ ] Profile settings

### Phase 6: Integration and Polish

- [ ] Socket.IO integration
- [ ] Real-time query invalidation
- [ ] Argument reporting
- [ ] Admin moderation dashboard
- [ ] Loading and skeleton states
- [ ] Error and empty states
- [ ] Responsive design
- [ ] End-to-end testing

## Suggested Frontend Routes

| Route                | Page                 |
| -------------------- | -------------------- |
| /                    | Landing page         |
| /login               | Login                |
| /register            | Registration         |
| /dashboard           | Dashboard            |
| /debates             | Explore debates      |
| /debates/create      | Create debate        |
| /debates/:id         | Debate Arena         |
| /debates/:id/edit    | Edit debate          |
| /debates/:id/results | Debate results       |
| /daily               | Daily Debate         |
| /daily/history       | Daily Debate archive |
| /leaderboard         | Leaderboard          |
| /profile             | My profile           |
| /profile/:username   | Public profile       |
| /settings            | Profile settings     |
| /admin/reports       | Admin moderation     |

## API Documentation

The complete backend API documentation is available in
[server/README.md](./server/README.md).

It includes:

- Authentication and session management
- API endpoints and request/response formats
- TypeScript interfaces
- Debate lifecycle and business rules
- Participation and argument management
- Voting and result calculations
- Reputation and leaderboard
- Socket.IO events
- Moderation endpoints

The frontend should follow the documented API contracts
and avoid duplicating backend business logic.

## Project Status

| Module                  | Backend     | Frontend |
| ----------------------- | ----------- | -------- |
| Authentication          | Implemented | Pending  |
| Debate Management       | Implemented | Pending  |
| Participation           | Implemented | Pending  |
| Arguments and Rebuttals | Implemented | Pending  |
| Voting and Results      | Implemented | Pending  |
| Reputation              | Implemented | Pending  |
| Leaderboard             | Implemented | Pending  |
| User Profiles           | Implemented | Pending  |
| Real-Time Updates       | Implemented | Pending  |
| Moderation              | Implemented | Pending  |
| Deployment              | Pending     | Pending  |

# Debate Hub

A full-stack debate platform built using the MERN stack,
TypeScript, JWT authentication and shadcn/ui.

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

### Development

Run both the frontend and backend:

```bash
npm run dev
```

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

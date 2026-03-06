# Schallplatten Backend

Backend service for managing a collection of vinyl records and CDs.

## Prerequisites

- Node.js 20+
- Docker and Docker Compose
- npm or yarn

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy the environment file:
```bash
cp .env.example .env
```

3. Start the PostgreSQL database:
```bash
docker-compose up -d
```

4. Run database migrations:
```bash
npm run build
npm run db:migrate
```

## Development

Start the development server with hot reload:
```bash
npm run dev
```

## Scripts

- `npm run build` - Build the TypeScript project
- `npm run dev` - Start development server with hot reload
- `npm run start` - Start the production server
- `npm test` - Run unit tests
- `npm run test:watch` - Run tests in watch mode
- `npm run db:migrate` - Run database migrations

## Database Management

To stop the database:
```bash
docker-compose down
```

To reset the database (WARNING: deletes all data):
```bash
docker-compose down -v
docker-compose up -d
npm run build
npm run db:migrate
```

## Project Structure

```
src/
├── services/          # Business logic services
├── migrations/        # SQL migration scripts
└── index.ts          # Application entry point
```

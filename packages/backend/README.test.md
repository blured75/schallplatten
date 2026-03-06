# Testing Guide

## Prerequisites

- Docker and Docker Compose must be running on the local machine
- PostgreSQL database accessible via docker-compose

**Start the database:**
```bash
# From the backend directory
docker compose -f docker-compose.integration.yml --env-file .env.integration up -d
```

It will start the database for integration on port 5433

## Setup

### 1. Run Migrations on the integration Database

```bash
# Run migrations
npm run db:migrate
```

### 3. Configure integration Environment

Copy `.env.integration.example` to `.env.integration` and update if needed:

```bash
cp .env.integration.example .env.integration
```

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Integration Tests Only
```bash
npm run test:integration
```

### Run Unit Tests Only
```bash
npm run test:unit
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Run Integration Tests with Coverage
```bash
npm run test:coverage:integration
```

## Test Structure

```
src/
  dao/
    __tests__/
      test-db-config.ts          # Shared test database configuration
      ArtistDAO.integration.test.ts    # Artist DAO integration tests
      MediaDAO.integration.test.ts     # Media DAO integration tests
      MediaArtistDAO.integration.test.ts  # Junction table DAO integration tests
```

## Coverage Reports

After running `npm run test:coverage`, view coverage reports:

- **Terminal**: Summary displayed in console
- **HTML**: Open `coverage/lcov-report/index.html` in browser
- **LCOV**: `coverage/lcov.info` for CI/CD integration

## Coverage Thresholds

Minimum coverage requirements:
- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%
- **Statements**: 70%

## Integration Test Guidelines

### Transaction Rollback
Each test runs in a transaction that is rolled back after completion, ensuring test isolation.

### Test Data
Tests create their own data and clean up automatically via transaction rollback.

### Database State
The `beforeAll` hook cleans the database, but each test is isolated from others.

## CI/CD Integration

Coverage reports are generated in multiple formats:
- `text`: Console output
- `lcov`: For code coverage tools (Codecov, Coveralls)
- `html`: For local viewing
- `json-summary`: For automated reporting

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Verify test database exists
- Check `.env.integration` credentials

### Test Timeouts
- Default timeout is 30 seconds
- Adjust in `jest.config.js` if needed

### Transaction Issues
- Ensure tests use `BEGIN` and `ROLLBACK`
- Don't commit within tests
- Use the shared `client` from `beforeEach`

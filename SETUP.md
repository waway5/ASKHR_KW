# ASKHR KW - Project Setup Instructions

## Prerequisites

- Node.js 18+
- npm 10+
- PostgreSQL 14+

## Setup Steps

1. **Install Node.js** from https://nodejs.org/

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   # Edit .env files with your MiniMax API key and database URL
   ```

4. **Generate Prisma client**:
   ```bash
   cd apps/api
   npx prisma generate
   ```

5. **Run database migrations** (if database is available):
   ```bash
   cd apps/api
   npx prisma migrate dev
   ```

6. **Start development servers**:
   ```bash
   npm run dev
   ```

   This will start:
   - Next.js web app at http://localhost:3000
   - Express API at http://localhost:3001

## Project Structure

```
askhr-kw/
├── apps/
│   ├── web/          # Next.js 15 app with App Router
│   └── api/          # Express.js API server
├── packages/
│   └── types/        # Shared TypeScript types
├── turbo.json        # Turborepo configuration
└── package.json      # Root workspace config
```

## Available Scripts

- `npm run dev` - Start all dev servers
- `npm run build` - Build all packages
- `npm run lint` - Lint all packages
- `npm run format` - Format code with Prettier

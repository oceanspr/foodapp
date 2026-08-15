# FoodApp - Modern Food Ordering Platform

A production-ready food ordering application built with microservices architecture, featuring a Node.js/TypeScript backend and React frontend.

## 📋 Table of Contents

- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Development](#development)
- [Testing](#testing)
- [Documentation](#documentation)
- [Contributing](#contributing)

## 🏗️ Architecture

This project uses a **microservices architecture** with the following components:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                          │
│                    http://localhost:5173                         │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway (Express)                       │
│              Routes requests to microservices                    │
│              JWT Authentication & Authorization                 │
│                   http://localhost:3000                         │
└─────────────────────────────────────────────────────────────────┘
          ↓                    ↓                    ↓
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  User Service    │  │ Restaurant Srvc  │  │  Order Service   │
│   (Port 3001)    │  │   (Port 3002)    │  │   (Port 3003)    │
└──────────────────┘  └──────────────────┘  └──────────────────┘
          ↓                    ↓                    ↓
┌─────────────────────────────────────────────────────────────────┐
│         PostgreSQL Database (Shared, can split later)            │
│                    Port 5432                                    │
└─────────────────────────────────────────────────────────────────┘
```

**Key Services:**

- **API Gateway:** Entry point, JWT authentication, request routing
- **User Service:** User authentication, profiles, addresses
- **Restaurant Service:** Restaurant data, menus, ratings
- **Order Service:** Order management, status tracking
- **Payment Service:** Payment processing (mocked for MVP)

## ✨ Features

- ✅ User authentication with JWT (access + refresh tokens)
- ✅ Restaurant browsing and menu management
- ✅ Shopping cart and order placement
- ✅ Order status tracking
- ✅ Role-based access control (Customer, Restaurant, Admin)
- ✅ PostgreSQL database with migrations
- ✅ Docker Compose for easy local development
- ✅ Comprehensive API documentation (Swagger)
- ✅ Unit and integration tests
- ✅ TypeScript with strict mode for type safety

## 🛠️ Tech Stack

### Backend

- **Node.js 18+** - JavaScript runtime
- **TypeScript** - Static typing
- **Express.js** - Web framework
- **PostgreSQL** - Relational database
- **Jest** - Testing framework
- **Supertest** - HTTP testing
- **TypeORM** - ORM (optional, can use Knex)

### Frontend

- **React 18** - UI library
- **Vite** - Build tool (faster than CRA)
- **TypeScript** - Static typing
- **React Router** - Client-side routing
- **Zustand/Context API** - State management
- **Vitest** - Testing framework
- **Tailwind CSS** - Styling

### DevOps

- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **GitHub Actions** - CI/CD (optional)

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** and **npm 9+**
- **Docker** and **Docker Compose**
- **Git**

### Development Mode (All Services)

```bash
# Clone the repository
git clone <repo-url>
cd foodapp

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start all services with Docker Compose
npm run dev

# The app will be available at:
# Frontend: http://localhost
# API Gateway: http://localhost:3000
# API Documentation: http://localhost:3000/api/docs
```

### Local Development (Without Docker)

```bash
# Install dependencies
npm install

# Run database migrations (requires PostgreSQL running)
npm run db:migrate

# Seed sample data
npm run db:seed

# Start all services in development mode
npm run dev:services

# In another terminal, start the frontend
npm run dev:frontend
```

### Stop Services

```bash
npm run dev:down
```

### View Logs

```bash
npm run dev:logs
# or specific service:
docker-compose logs -f api-gateway
```

## 📁 Project Structure

```
foodapp/
├── backend/
│   ├── api-gateway/              # Main API Gateway service
│   │   ├── src/
│   │   │   ├── controllers/      # Express route handlers
│   │   │   ├── middleware/       # Auth, error handling, logging
│   │   │   ├── services/         # Business logic
│   │   │   ├── types/            # TypeScript interfaces
│   │   │   └── index.ts          # Entry point
│   │   ├── tests/                # Integration tests
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── services/
│   │   ├── user-service/         # Authentication, user management
│   │   ├── restaurant-service/   # Restaurant and menu data
│   │   ├── order-service/        # Order management
│   │   ├── payment-service/      # Payment processing
│   │   └── [structure similar to above]
│   │
│   └── shared/                   # Shared utilities, types, middleware
│       ├── src/
│       │   ├── types/            # Common TypeScript types
│       │   ├── utils/            # Helper functions
│       │   ├── errors/           # Custom error classes
│       │   └── middleware/       # Shared middleware
│       └── package.json
│
├── frontend/                     # React application
│   ├── src/
│   │   ├── components/           # Reusable React components
│   │   ├── pages/                # Page components
│   │   ├── services/             # API client, hooks
│   │   ├── hooks/                # Custom React hooks
│   │   ├── types/                # TypeScript interfaces
│   │   ├── utils/                # Utility functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tests/                    # Component tests
│   ├── Dockerfile
│   ├── vite.config.ts
│   └── package.json
│
├── docs/                         # Documentation
│   ├── ARCHITECTURE.md           # Architecture overview
│   ├── API.md                    # API endpoints
│   ├── SETUP.md                  # Setup instructions
│   └── adr/                      # Architecture Decision Records
│
├── docker-compose.yml            # Multi-container setup
├── .env.example                  # Environment template
├── .gitignore
├── .eslintrc.json               # ESLint config
├── .prettierrc                  # Prettier config
├── tsconfig.json               # Root TypeScript config
└── package.json                # Root package.json (workspaces)
```

## 💻 Development

### Running Individual Services

```bash
# Start only API Gateway in development
cd backend/api-gateway
npm run dev

# Start only User Service
cd backend/services/user-service
npm run dev

# Start only Frontend
cd frontend
npm run dev
```

### Code Quality

```bash
# Lint all services
npm run lint

# Format code
npm run format

# Run tests
npm run test

# Generate coverage report
npm run test:coverage
```

### Database Management

```bash
# Run migrations
npm run db:migrate

# Seed data
npm run db:seed

# Reset database
npm run db:reset
```

## 🧪 Testing

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage

# Run only integration tests
npm run test:integration

# Run only unit tests
npm run test:unit
```

## 📚 Documentation

- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - Detailed architecture overview
- **[API.md](./docs/API.md)** - Complete API reference and endpoints
- **[SETUP.md](./docs/SETUP.md)** - Local development setup guide
- **[Swagger/OpenAPI](http://localhost:3000/api/docs)** - Interactive API documentation (when running)

## 🤝 Contributing

1. Create a feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see LICENSE file for details.

## 📞 Support

For issues, questions, or suggestions, please open an issue on GitHub.

---

**Happy coding!** 🍕🍔🍜

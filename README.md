# API Gateway - Microservices Proxy

An enterprise-grade API Gateway built with Node.js and Express, acting as a secure reverse proxy for microservices.

## Features
- **Reverse Proxy**: Routes `/api/users` and `/api/orders` to their respective microservices.
- **JWT Authentication**: Securely validates incoming requests using JSON Web Tokens.
- **RBAC (Role-Based Access Control)**: Enforces access rules based on user roles (admin, user).
- **Multi-Tenant Isolation**: Extracts `tenantId` from JWT and forwards it via `x-tenant-id` header to downstream services.
- **Global Rate Limiting**: Protects against DDoS and brute-force attacks (5 requests/minute limit).
- **JSON Standardized Errors**: Ensures a consistent API response format for 404s and proxy errors.
- **Health Monitoring**: Includes a `/` endpoint for gateway health checks.
- **Dockerized**: Ready for containerized deployment.

## Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Proxy**: `http-proxy-middleware` (v3)
- **Security**: `jsonwebtoken`, `express-rate-limit`
- **Environment**: `dotenv`

## Installation & Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment**:
   Create a `.env` file (see examples in the codebase).
   ```env
   PORT=3000
   JWT_SECRET=your_secret_key
   USER_SERVICE_URL=http://localhost:4000
   ORDER_SERVICE_URL=http://localhost:5000
   ```

3. **Start the Gateway**:
   ```bash
   npm start
   ```

## QA & Testing
A comprehensive automated test suite is included in the `scripts/` directory.

To run the diagnostics:
```bash
node scripts/qa_test_suite.js
```

The test suite covers:
- JWT validation (Valid, Expired, Missing)
- RBAC enforcement
- Tenant context mapping
- Rate limit verification
- Performance benchmarking (100 concurrent requests)

## Deployment
Build and run the Docker container:
```bash
docker build -t api-gateway .
docker run -p 3000:3000 api-gateway
```

const express = require("express");
const auth = require("./middleware/auth");
const rbac = require("./middleware/rbac");
const tenant = require("./middleware/tenant");
const limiter = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");
const { userProxy, orderProxy } = require("./proxy/proxyRoutes");

const app = express();

app.use(express.json());

// ✅ Global rate limiting
app.use(limiter);

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Health check
app.get("/", (req, res) => {
  res.send("API Gateway running...");
});

// Protected routes
app.use("/api/users", auth, tenant, rbac(["admin", "user"]), userProxy);
app.use("/api/orders", auth, tenant, rbac(["admin"]), orderProxy);

// 404 Handler for undefined routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Error handler (LAST middleware)
app.use(errorHandler);

module.exports = app;
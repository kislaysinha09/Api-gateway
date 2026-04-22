const rateLimit = require("express-rate-limit");

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 5, // 5 requests per minute
  message: {
    success: false,
    message: "Too many requests, try again later"
  }
});

module.exports = limiter;
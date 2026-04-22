require("dotenv").config();
const { createProxyMiddleware } = require("http-proxy-middleware");

const createTenantProxy = (target, path) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (pathReq) => {
      const newPath = pathReq.replace(new RegExp(`^${path}`), "");
      return newPath === "" ? "/" : newPath;
    },
    on: {
      proxyReq: (proxyReq, req) => {
        console.log("Proxying request to:", target + req.url);
        console.log("Tenant in proxy:", req.tenantId);
        if (req.tenantId) {
          proxyReq.setHeader("x-tenant-id", req.tenantId);
        }
      },
      error: (err, req, res) => {
        console.error("Proxy Error:", err.message, "Target:", target);
        res.status(502).json({
          message: "Downstream service error or unreachable",
          error: err.message,
          target: target
        });
      }
    }
  });
};

const userProxy = createTenantProxy(process.env.USER_SERVICE_URL, "/api/users");
const orderProxy = createTenantProxy(process.env.ORDER_SERVICE_URL, "/api/orders");

module.exports = {
  userProxy,
  orderProxy
};
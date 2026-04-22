const tenantMiddleware = (req, res, next) => {
  try {
    const userTenant = req.user.tenantId;

    if (!userTenant) {
      return res.status(400).json({
        message: "Tenant ID missing in token"
      });
    }

    // Attach tenant to request
    req.tenantId = userTenant;

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = tenantMiddleware;
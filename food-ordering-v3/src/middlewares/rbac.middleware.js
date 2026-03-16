import { ApiError } from "../utils/ApiError.js";

// Usage: authorizeRoles("ADMIN", "MANAGER")
export const authorizeRoles = (...roles) => (req, _, next) => {
  if (!roles.includes(req.user?.role)) {
    throw new ApiError(403, `Access denied. Required: ${roles.join(", ")}`);
  }
  next();
};

// Attaches req.countryFilter — Admins get {}, others get { country: user.country }
export const enforceCountryScope = (req, _, next) => {
  req.countryFilter = req.user.role === "ADMIN" ? {} : { country: req.user.country };
  next();
};

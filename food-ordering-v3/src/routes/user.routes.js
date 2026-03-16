// src/routes/user.routes.js
// Thin REST layer — only used for login/register so browsers can receive
// HttpOnly cookies. All other operations go through GraphQL.

import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse }  from "../utils/ApiResponse.js";
import { ApiError }     from "../utils/ApiError.js";
import { generateTokens, hashPassword, comparePassword, sanitizeUser } from "../models/user.model.js";
import { verifyJWT }    from "../middlewares/auth.middleware.js";
import { db }           from "../db/index.js";
import { COOKIE_OPTIONS } from "../constant.js";

const router = Router();

// POST /api/v1/auth/register
router.post("/register", asyncHandler(async (req, res) => {
  const { name, email, password, country } = req.body;
  if ([name, email, password, country].some((f) => !f?.trim())) {
    throw new ApiError(400, "name, email, password and country are required");
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, "Email already registered");

  const hashed = await hashPassword(password);
  const user   = await db.user.create({ data: { name, email, password: hashed, country: country.toUpperCase(), role: "MEMBER" } });
  const { accessToken, refreshToken } = await generateTokens(user.id);

  return res
    .status(201)
    .cookie("accessToken",  accessToken,  COOKIE_OPTIONS)
    .cookie("refreshToken", refreshToken, COOKIE_OPTIONS)
    .json(new ApiResponse(201, { user: sanitizeUser(user), accessToken }, "Registered successfully"));
}));

// POST /api/v1/auth/login
router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, "Email and password are required");

  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new ApiError(401, "Invalid credentials");

  const valid = await comparePassword(password, user.password);
  if (!valid) throw new ApiError(401, "Invalid credentials");

  const { accessToken, refreshToken } = await generateTokens(user.id);

  return res
    .status(200)
    .cookie("accessToken",  accessToken,  COOKIE_OPTIONS)
    .cookie("refreshToken", refreshToken, COOKIE_OPTIONS)
    .json(new ApiResponse(200, { user: sanitizeUser(user), accessToken }, "Logged in successfully"));
}));

// POST /api/v1/auth/logout
router.post("/logout", verifyJWT, asyncHandler(async (req, res) => {
  await db.user.update({ where: { id: req.user.id }, data: { refreshToken: null } });
  return res
    .status(200)
    .clearCookie("accessToken",  COOKIE_OPTIONS)
    .clearCookie("refreshToken", COOKIE_OPTIONS)
    .json(new ApiResponse(200, {}, "Logged out successfully"));
}));

// POST /api/v1/auth/refresh-token
router.post("/refresh-token", asyncHandler(async (req, res) => {
  const { default: jwt } = await import("jsonwebtoken");
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) throw new ApiError(401, "Refresh token missing");

  let decoded;
  try { decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET); }
  catch { throw new ApiError(401, "Invalid or expired refresh token"); }

  const user = await db.user.findUnique({ where: { id: decoded.id } });
  if (!user || user.refreshToken !== token) throw new ApiError(401, "Refresh token revoked");

  const { accessToken, refreshToken } = await generateTokens(user.id);

  return res
    .status(200)
    .cookie("accessToken",  accessToken,  COOKIE_OPTIONS)
    .cookie("refreshToken", refreshToken, COOKIE_OPTIONS)
    .json(new ApiResponse(200, { accessToken }, "Token refreshed"));
}));

export default router;

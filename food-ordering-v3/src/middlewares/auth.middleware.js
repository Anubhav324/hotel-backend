import jwt from "jsonwebtoken";
import { db } from "../db/index.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyJWT = asyncHandler(async (req, _, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "");

  if (!token) throw new ApiError(401, "Unauthorized request");

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired access token");
  }

  const user = await db.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, email: true, name: true, role: true, country: true, createdAt: true },
  });

  if (!user) throw new ApiError(401, "User not found");

  req.user = user;
  next();
});

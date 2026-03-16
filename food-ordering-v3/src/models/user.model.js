import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { db } from "../db/index.js";

export const generateTokens = async (userId) => {
  const user = await db.user.findUnique({ where: { id: userId } });

  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role, country: user.country },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "1d" }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "10d" }
  );

  await db.user.update({ where: { id: userId }, data: { refreshToken } });

  return { accessToken, refreshToken };
};

export const hashPassword = (password) => bcrypt.hash(password, 10);
export const comparePassword = (plain, hashed) => bcrypt.compare(plain, hashed);

export const sanitizeUser = (user) => {
  const { password, refreshToken, ...safe } = user;
  return safe;
};

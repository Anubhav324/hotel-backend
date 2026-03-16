import jwt from "jsonwebtoken";
import { db } from "../db/index.js";

export const buildContext = async ({ req }) => {
  let currentUser = null;

  const token =
    req.cookies?.accessToken ||
    req.headers?.authorization?.replace("Bearer ", "");

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      currentUser = await db.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, email: true, name: true, role: true, country: true, createdAt: true },
      });
    } catch {
      // Token invalid — currentUser stays null
    }
  }

  return { currentUser, db, req };
};

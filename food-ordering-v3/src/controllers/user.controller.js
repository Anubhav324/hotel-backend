import { GraphQLError } from "graphql";
import jwt from "jsonwebtoken";
import { db } from "../db/index.js";
import { generateTokens, hashPassword, comparePassword, sanitizeUser } from "../models/user.model.js";
import { requireAuth, requireRoles } from "../utils/resolverGuards.js";
import { COOKIE_OPTIONS } from "../constant.js";

export const userResolvers = {
  Query: {
    me: (_, __, ctx) => {
      requireAuth(ctx);
      return ctx.currentUser;
    },

    users: async (_, __, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN", "MANAGER");
      const where = ctx.currentUser.role === "ADMIN" ? {} : { country: ctx.currentUser.country };
      return db.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, country: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      });
    },

    user: async (_, { id }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN", "MANAGER");
      const user = await db.user.findUnique({
        where: { id },
        select: { id: true, name: true, email: true, role: true, country: true, createdAt: true },
      });
      if (!user) throw new GraphQLError("User not found", { extensions: { code: "NOT_FOUND" } });
      if (ctx.currentUser.role !== "ADMIN" && user.country !== ctx.currentUser.country) {
        throw new GraphQLError("You cannot view users from another country", { extensions: { code: "FORBIDDEN" } });
      }
      return user;
    },
  },

  Mutation: {
    register: async (_, { input }, ctx) => {
      const { name, email, password, country } = input;
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) throw new GraphQLError("Email already registered", { extensions: { code: "CONFLICT" } });

      const hashed = await hashPassword(password);
      const user = await db.user.create({
        data: { name, email, password: hashed, country, role: "MEMBER" },
      });

      const { accessToken, refreshToken } = await generateTokens(user.id);
      ctx.req.res.cookie("accessToken", accessToken, COOKIE_OPTIONS);
      ctx.req.res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

      return { accessToken, user: sanitizeUser(user) };
    },

    login: async (_, { input }, ctx) => {
      const { email, password } = input;
      const user = await db.user.findUnique({ where: { email } });
      if (!user) throw new GraphQLError("Invalid credentials", { extensions: { code: "UNAUTHENTICATED" } });

      const valid = await comparePassword(password, user.password);
      if (!valid) throw new GraphQLError("Invalid credentials", { extensions: { code: "UNAUTHENTICATED" } });

      const { accessToken, refreshToken } = await generateTokens(user.id);
      ctx.req.res.cookie("accessToken", accessToken, COOKIE_OPTIONS);
      ctx.req.res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

      return { accessToken, user: sanitizeUser(user) };
    },

    logout: async (_, __, ctx) => {
      requireAuth(ctx);
      await db.user.update({ where: { id: ctx.currentUser.id }, data: { refreshToken: null } });
      ctx.req.res.clearCookie("accessToken", COOKIE_OPTIONS);
      ctx.req.res.clearCookie("refreshToken", COOKIE_OPTIONS);
      return true;
    },

    refreshAccessToken: async (_, { refreshToken }, ctx) => {
      let decoded;
      try {
        decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      } catch {
        throw new GraphQLError("Invalid or expired refresh token", { extensions: { code: "UNAUTHENTICATED" } });
      }
      const user = await db.user.findUnique({ where: { id: decoded.id } });
      if (!user || user.refreshToken !== refreshToken) {
        throw new GraphQLError("Refresh token revoked", { extensions: { code: "UNAUTHENTICATED" } });
      }
      const tokens = await generateTokens(user.id);
      ctx.req.res.cookie("accessToken", tokens.accessToken, COOKIE_OPTIONS);
      ctx.req.res.cookie("refreshToken", tokens.refreshToken, COOKIE_OPTIONS);
      return { accessToken: tokens.accessToken, user: sanitizeUser(user) };
    },

    changePassword: async (_, { oldPassword, newPassword }, ctx) => {
      requireAuth(ctx);
      const user = await db.user.findUnique({ where: { id: ctx.currentUser.id } });
      const valid = await comparePassword(oldPassword, user.password);
      if (!valid) throw new GraphQLError("Incorrect old password", { extensions: { code: "BAD_REQUEST" } });
      const hashed = await hashPassword(newPassword);
      await db.user.update({ where: { id: ctx.currentUser.id }, data: { password: hashed } });
      return true;
    },

    updateUserRole: async (_, { userId, role }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");
      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user) throw new GraphQLError("User not found", { extensions: { code: "NOT_FOUND" } });
      return db.user.update({
        where: { id: userId },
        data: { role },
        select: { id: true, name: true, email: true, role: true, country: true, createdAt: true },
      });
    },
  },
};

import { GraphQLError } from "graphql";
import { db } from "../db/index.js";
import { requireAuth, requireRoles, requireCountryAccess } from "../utils/resolverGuards.js";

export const restaurantResolvers = {
  Query: {
    restaurants: async (_, __, ctx) => {
      requireAuth(ctx);
      const where = ctx.currentUser.role === "ADMIN" ? {} : { country: ctx.currentUser.country };
      return db.restaurant.findMany({ where, include: { menuItems: true }, orderBy: { createdAt: "desc" } });
    },

    restaurant: async (_, { id }, ctx) => {
      requireAuth(ctx);
      const restaurant = await db.restaurant.findUnique({ where: { id }, include: { menuItems: true } });
      if (!restaurant) throw new GraphQLError("Restaurant not found", { extensions: { code: "NOT_FOUND" } });
      requireCountryAccess(ctx, restaurant.country);
      return restaurant;
    },

    menuItems: async (_, { restaurantId }, ctx) => {
      requireAuth(ctx);
      const restaurant = await db.restaurant.findUnique({ where: { id: restaurantId } });
      if (!restaurant) throw new GraphQLError("Restaurant not found", { extensions: { code: "NOT_FOUND" } });
      requireCountryAccess(ctx, restaurant.country);
      return db.menuItem.findMany({ where: { restaurantId, available: true }, orderBy: { category: "asc" } });
    },
  },

  Mutation: {
    createRestaurant: async (_, { input }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");
      return db.restaurant.create({ data: input, include: { menuItems: true } });
    },

    updateRestaurant: async (_, { id, name, description }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");
      const existing = await db.restaurant.findUnique({ where: { id } });
      if (!existing) throw new GraphQLError("Restaurant not found", { extensions: { code: "NOT_FOUND" } });
      return db.restaurant.update({
        where: { id },
        data: { ...(name && { name }), ...(description && { description }) },
        include: { menuItems: true },
      });
    },

    addMenuItem: async (_, { restaurantId, input }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");
      const restaurant = await db.restaurant.findUnique({ where: { id: restaurantId } });
      if (!restaurant) throw new GraphQLError("Restaurant not found", { extensions: { code: "NOT_FOUND" } });
      return db.menuItem.create({ data: { ...input, restaurantId } });
    },

    updateMenuItem: async (_, { id, input }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");
      const item = await db.menuItem.findUnique({ where: { id } });
      if (!item) throw new GraphQLError("Menu item not found", { extensions: { code: "NOT_FOUND" } });
      return db.menuItem.update({ where: { id }, data: input });
    },
  },
};

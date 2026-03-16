import { GraphQLError } from "graphql";
import { db } from "../db/index.js";
import { requireAuth } from "../utils/resolverGuards.js";

const cartInclude = { items: { include: { menuItem: { include: { restaurant: true } } } } };

const getOrCreateCart = async (userId) => {
  let cart = await db.cart.findUnique({ where: { userId }, include: cartInclude });
  if (!cart) cart = await db.cart.create({ data: { userId }, include: cartInclude });
  return cart;
};

export const cartResolvers = {
  Query: {
    myCart: async (_, __, ctx) => {
      requireAuth(ctx);
      return getOrCreateCart(ctx.currentUser.id);
    },
  },

  Mutation: {
    addToCart: async (_, { menuItemId, quantity }, ctx) => {
      requireAuth(ctx);
      if (quantity < 1) throw new GraphQLError("Quantity must be at least 1", { extensions: { code: "BAD_REQUEST" } });

      const menuItem = await db.menuItem.findUnique({ where: { id: menuItemId }, include: { restaurant: true } });
      if (!menuItem) throw new GraphQLError("Menu item not found", { extensions: { code: "NOT_FOUND" } });
      if (!menuItem.available) throw new GraphQLError("Menu item is unavailable", { extensions: { code: "BAD_REQUEST" } });

      // Extension: country scope
      if (ctx.currentUser.role !== "ADMIN" && menuItem.restaurant.country !== ctx.currentUser.country) {
        throw new GraphQLError("You can only add items from restaurants in your country", { extensions: { code: "FORBIDDEN" } });
      }

      const cart = await getOrCreateCart(ctx.currentUser.id);

      // Prevent mixing restaurants
      if (cart.items.length > 0) {
        const existingRestaurantId = cart.items[0].menuItem.restaurantId;
        if (existingRestaurantId !== menuItem.restaurantId) {
          throw new GraphQLError("Cart has items from another restaurant. Clear cart first.", { extensions: { code: "CONFLICT" } });
        }
      }

      const existing = cart.items.find((i) => i.menuItemId === menuItemId);
      if (existing) {
        await db.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } });
      } else {
        await db.cartItem.create({ data: { cartId: cart.id, menuItemId, quantity } });
      }

      return getOrCreateCart(ctx.currentUser.id);
    },

    updateCartItem: async (_, { cartItemId, quantity }, ctx) => {
      requireAuth(ctx);
      if (quantity < 1) throw new GraphQLError("Quantity must be at least 1", { extensions: { code: "BAD_REQUEST" } });
      const cart = await getOrCreateCart(ctx.currentUser.id);
      const item = cart.items.find((i) => i.id === cartItemId);
      if (!item) throw new GraphQLError("Cart item not found", { extensions: { code: "NOT_FOUND" } });
      await db.cartItem.update({ where: { id: cartItemId }, data: { quantity } });
      return getOrCreateCart(ctx.currentUser.id);
    },

    removeFromCart: async (_, { cartItemId }, ctx) => {
      requireAuth(ctx);
      const cart = await getOrCreateCart(ctx.currentUser.id);
      const item = cart.items.find((i) => i.id === cartItemId);
      if (!item) throw new GraphQLError("Cart item not found", { extensions: { code: "NOT_FOUND" } });
      await db.cartItem.delete({ where: { id: cartItemId } });
      return getOrCreateCart(ctx.currentUser.id);
    },

    clearCart: async (_, __, ctx) => {
      requireAuth(ctx);
      const cart = await db.cart.findUnique({ where: { userId: ctx.currentUser.id } });
      if (cart) await db.cartItem.deleteMany({ where: { cartId: cart.id } });
      return getOrCreateCart(ctx.currentUser.id);
    },
  },
};

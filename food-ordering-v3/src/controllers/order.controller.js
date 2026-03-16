import { GraphQLError } from "graphql";
import { db } from "../db/index.js";
import { requireAuth, requireRoles, requireCountryAccess } from "../utils/resolverGuards.js";
import { buildOrderScope, orderInclude, calculateTotal } from "../models/order.model.js";

export const orderResolvers = {
  Query: {
    orders: async (_, __, ctx) => {
      requireAuth(ctx);
      const where = buildOrderScope(ctx.currentUser);
      return db.order.findMany({ where, include: orderInclude, orderBy: { createdAt: "desc" } });
    },

    order: async (_, { id }, ctx) => {
      requireAuth(ctx);
      const order = await db.order.findUnique({ where: { id }, include: orderInclude });
      if (!order) throw new GraphQLError("Order not found", { extensions: { code: "NOT_FOUND" } });

      if (ctx.currentUser.role === "MEMBER" && order.userId !== ctx.currentUser.id) {
        throw new GraphQLError("You can only view your own orders", { extensions: { code: "FORBIDDEN" } });
      }
      if (ctx.currentUser.role === "MANAGER") {
        requireCountryAccess(ctx, order.restaurant.country);
      }
      return order;
    },
  },

  Mutation: {
    // All roles — create order from cart
    createOrder: async (_, __, ctx) => {
      requireAuth(ctx);

      const cart = await db.cart.findUnique({
        where: { userId: ctx.currentUser.id },
        include: { items: { include: { menuItem: true } } },
      });

      if (!cart || cart.items.length === 0) {
        throw new GraphQLError("Your cart is empty", { extensions: { code: "BAD_REQUEST" } });
      }

      const restaurantId = cart.items[0].menuItem.restaurantId;
      const totalAmount  = calculateTotal(cart.items);

      const order = await db.order.create({
        data: {
          userId: ctx.currentUser.id,
          restaurantId,
          totalAmount,
          status: "PENDING",
          items: {
            create: cart.items.map((i) => ({
              menuItemId: i.menuItemId,
              quantity:   i.quantity,
              unitPrice:  i.menuItem.price,
            })),
          },
        },
        include: orderInclude,
      });

      // Clear cart after placing order
      await db.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    },

    // Admin & Manager only
    cancelOrder: async (_, { id }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN", "MANAGER");

      const order = await db.order.findUnique({ where: { id }, include: { restaurant: true } });
      if (!order) throw new GraphQLError("Order not found", { extensions: { code: "NOT_FOUND" } });
      if (order.status === "CANCELLED") throw new GraphQLError("Order is already cancelled", { extensions: { code: "BAD_REQUEST" } });
      if (order.status === "DELIVERED")  throw new GraphQLError("Cannot cancel a delivered order", { extensions: { code: "BAD_REQUEST" } });

      if (ctx.currentUser.role === "MANAGER") requireCountryAccess(ctx, order.restaurant.country);

      return db.order.update({ where: { id }, data: { status: "CANCELLED" }, include: orderInclude });
    },

    // Admin & Manager only
    updateOrderStatus: async (_, { id, status }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN", "MANAGER");

      const order = await db.order.findUnique({ where: { id }, include: { restaurant: true } });
      if (!order) throw new GraphQLError("Order not found", { extensions: { code: "NOT_FOUND" } });

      if (ctx.currentUser.role === "MANAGER") requireCountryAccess(ctx, order.restaurant.country);

      return db.order.update({ where: { id }, data: { status }, include: orderInclude });
    },
  },
};

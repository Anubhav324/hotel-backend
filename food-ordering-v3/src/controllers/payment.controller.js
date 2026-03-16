import { GraphQLError } from "graphql";
import { db } from "../db/index.js";
import { requireAuth, requireRoles, requireCountryAccess } from "../utils/resolverGuards.js";

export const paymentResolvers = {
  Query: {
    paymentMethods: async (_, __, ctx) => {
      requireAuth(ctx);
      const where = ctx.currentUser.role === "ADMIN" ? {} : { userId: ctx.currentUser.id };
      return db.paymentMethod.findMany({
        where,
        include: ctx.currentUser.role === "ADMIN"
          ? { user: { select: { id: true, name: true, email: true } } }
          : undefined,
        orderBy: { createdAt: "desc" },
      });
    },

    payments: async (_, __, ctx) => {
      requireAuth(ctx);
      let where = {};
      if (ctx.currentUser.role === "MANAGER") {
        where = { order: { restaurant: { country: ctx.currentUser.country } } };
      } else if (ctx.currentUser.role === "MEMBER") {
        where = { order: { userId: ctx.currentUser.id } };
      }
      return db.payment.findMany({
        where,
        include: {
          order:         { include: { restaurant: true } },
          paymentMethod: true,
        },
        orderBy: { createdAt: "desc" },
      });
    },
  },

  Mutation: {
    // Admin & Manager only — checkout an order
    checkout: async (_, { orderId, paymentMethodId }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN", "MANAGER");

      const order = await db.order.findUnique({
        where: { id: orderId },
        include: { restaurant: true, payment: true },
      });

      if (!order)          throw new GraphQLError("Order not found",                      { extensions: { code: "NOT_FOUND"    } });
      if (order.payment)   throw new GraphQLError("Order has already been paid",           { extensions: { code: "BAD_REQUEST"  } });
      if (order.status === "CANCELLED") throw new GraphQLError("Cannot pay for a cancelled order", { extensions: { code: "BAD_REQUEST" } });

      if (ctx.currentUser.role === "MANAGER") requireCountryAccess(ctx, order.restaurant.country);

      const method = await db.paymentMethod.findUnique({ where: { id: paymentMethodId } });
      if (!method) throw new GraphQLError("Payment method not found", { extensions: { code: "NOT_FOUND" } });

      if (ctx.currentUser.role !== "ADMIN" && method.userId !== ctx.currentUser.id) {
        throw new GraphQLError("You can only use your own payment methods", { extensions: { code: "FORBIDDEN" } });
      }

      // Atomic: create payment + confirm order
      const [payment] = await db.$transaction([
        db.payment.create({
          data: { orderId, paymentMethodId, amount: order.totalAmount, status: "SUCCESS" },
          include: { paymentMethod: true, order: true },
        }),
        db.order.update({ where: { id: orderId }, data: { status: "CONFIRMED" } }),
      ]);

      return payment;
    },

    // Admin only — add payment method
    addPaymentMethod: async (_, { input }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");

      const { type, details, isDefault = false, userId } = input;
      const targetUserId = userId || ctx.currentUser.id;

      const target = await db.user.findUnique({ where: { id: targetUserId } });
      if (!target) throw new GraphQLError("Target user not found", { extensions: { code: "NOT_FOUND" } });

      if (isDefault) {
        await db.paymentMethod.updateMany({ where: { userId: targetUserId, isDefault: true }, data: { isDefault: false } });
      }

      return db.paymentMethod.create({ data: { type, details, isDefault, userId: targetUserId } });
    },

    // Admin only — update payment method
    updatePaymentMethod: async (_, { id, input }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");

      const method = await db.paymentMethod.findUnique({ where: { id } });
      if (!method) throw new GraphQLError("Payment method not found", { extensions: { code: "NOT_FOUND" } });

      if (input.isDefault === true) {
        await db.paymentMethod.updateMany({ where: { userId: method.userId, isDefault: true }, data: { isDefault: false } });
      }

      return db.paymentMethod.update({ where: { id }, data: input });
    },

    // Admin only — delete payment method
    deletePaymentMethod: async (_, { id }, ctx) => {
      requireAuth(ctx);
      requireRoles(ctx, "ADMIN");

      const method = await db.paymentMethod.findUnique({ where: { id } });
      if (!method) throw new GraphQLError("Payment method not found", { extensions: { code: "NOT_FOUND" } });

      const usedInPayment = await db.payment.findFirst({ where: { paymentMethodId: id } });
      if (usedInPayment) {
        throw new GraphQLError("Cannot delete a payment method already used in a transaction", { extensions: { code: "BAD_REQUEST" } });
      }

      await db.paymentMethod.delete({ where: { id } });
      return { success: true, message: `Payment method deleted successfully` };
    },
  },
};

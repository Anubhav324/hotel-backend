import { userResolvers }       from "../controllers/user.controller.js";
import { restaurantResolvers } from "../controllers/restaurant.controller.js";
import { cartResolvers }       from "../controllers/cart.controller.js";
import { orderResolvers }      from "../controllers/order.controller.js";
import { paymentResolvers }    from "../controllers/payment.controller.js";

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    ...restaurantResolvers.Query,
    ...cartResolvers.Query,
    ...orderResolvers.Query,
    ...paymentResolvers.Query,
  },
  Mutation: {
    ...userResolvers.Mutation,
    ...restaurantResolvers.Mutation,
    ...cartResolvers.Mutation,
    ...orderResolvers.Mutation,
    ...paymentResolvers.Mutation,
  },
};

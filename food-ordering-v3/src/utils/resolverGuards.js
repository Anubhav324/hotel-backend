import { GraphQLError } from "graphql";

export const requireAuth = (ctx) => {
  if (!ctx.currentUser) {
    throw new GraphQLError("You must be logged in", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
};

export const requireRoles = (ctx, ...roles) => {
  if (!roles.includes(ctx.currentUser?.role)) {
    throw new GraphQLError(`Access denied. Required role(s): ${roles.join(", ")}`, {
      extensions: { code: "FORBIDDEN" },
    });
  }
};

export const requireCountryAccess = (ctx, resourceCountry) => {
  if (ctx.currentUser.role === "ADMIN") return;
  if (resourceCountry && resourceCountry !== ctx.currentUser.country) {
    throw new GraphQLError(
      `Access denied. You can only access resources in ${ctx.currentUser.country}`,
      { extensions: { code: "FORBIDDEN" } }
    );
  }
};

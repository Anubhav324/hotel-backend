export const Role = Object.freeze({ ADMIN: "ADMIN", MANAGER: "MANAGER", MEMBER: "MEMBER" });
export const Country = Object.freeze({ INDIA: "INDIA", AMERICA: "AMERICA" });
export const OrderStatus = Object.freeze({ PENDING: "PENDING", CONFIRMED: "CONFIRMED", CANCELLED: "CANCELLED", DELIVERED: "DELIVERED" });
export const PaymentStatus = Object.freeze({ SUCCESS: "SUCCESS", FAILED: "FAILED", PENDING: "PENDING" });

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
};

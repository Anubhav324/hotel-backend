// Scope builder & shared include for orders

export const buildOrderScope = (user) => {
  if (user.role === "ADMIN") return {};
  if (user.role === "MANAGER") return { restaurant: { country: user.country } };
  return { userId: user.id }; // MEMBER
};

export const orderInclude = {
  items: { include: { menuItem: true } },
  restaurant: true,
  payment: { include: { paymentMethod: true } },
  user: { select: { id: true, name: true, email: true, role: true, country: true } },
};

export const calculateTotal = (cartItems) =>
  cartItems.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);

export const typeDefs = `#graphql

  enum Role        { ADMIN MANAGER MEMBER }
  enum Country     { INDIA AMERICA }
  enum OrderStatus { PENDING CONFIRMED CANCELLED DELIVERED }
  enum PaymentStatus { SUCCESS FAILED PENDING }

  # ── Types ──────────────────────────────────────────────────────────────────

  type User {
    id:        ID!
    name:      String!
    email:     String!
    role:      Role!
    country:   Country!
    createdAt: String!
  }

  type AuthPayload {
    accessToken: String!
    user:        User!
  }

  type MenuItem {
    id:           ID!
    name:         String!
    description:  String
    price:        Float!
    category:     String!
    available:    Boolean!
    restaurantId: String!
  }

  type Restaurant {
    id:          ID!
    name:        String!
    description: String
    country:     Country!
    menuItems:   [MenuItem!]!
    createdAt:   String!
  }

  type CartItem {
    id:       ID!
    quantity: Int!
    menuItem: MenuItem!
  }

  type Cart {
    id:     ID!
    userId: String!
    items:  [CartItem!]!
  }

  type OrderItem {
    id:        ID!
    quantity:  Int!
    unitPrice: Float!
    menuItem:  MenuItem!
  }

  type Payment {
    id:            ID!
    amount:        Float!
    status:        PaymentStatus!
    paymentMethod: PaymentMethod
    createdAt:     String!
  }

  type Order {
    id:          ID!
    status:      OrderStatus!
    totalAmount: Float!
    restaurant:  Restaurant!
    user:        User!
    items:       [OrderItem!]!
    payment:     Payment
    createdAt:   String!
    updatedAt:   String!
  }

  type PaymentMethod {
    id:        ID!
    type:      String!
    details:   String!
    isDefault: Boolean!
    userId:    String!
    createdAt: String!
  }

  type DeleteResult {
    success: Boolean!
    message: String!
  }

  # ── Inputs ─────────────────────────────────────────────────────────────────

  input RegisterInput {
    name:     String!
    email:    String!
    password: String!
    country:  Country!
  }

  input LoginInput {
    email:    String!
    password: String!
  }

  input CreateRestaurantInput {
    name:        String!
    description: String
    country:     Country!
  }

  input AddMenuItemInput {
    name:        String!
    description: String
    price:       Float!
    category:    String!
  }

  input UpdateMenuItemInput {
    name:        String
    description: String
    price:       Float
    category:    String
    available:   Boolean
  }

  input AddPaymentMethodInput {
    type:      String!
    details:   String!
    isDefault: Boolean
    userId:    String
  }

  input UpdatePaymentMethodInput {
    type:      String
    details:   String
    isDefault: Boolean
  }

  # ── Queries ────────────────────────────────────────────────────────────────

  type Query {
    # Auth
    me: User!

    # Users — Admin/Manager (country-scoped)
    users: [User!]!
    user(id: ID!): User!

    # Restaurants — All roles (country-scoped for non-admins)
    restaurants: [Restaurant!]!
    restaurant(id: ID!): Restaurant!
    menuItems(restaurantId: ID!): [MenuItem!]!

    # Cart — All roles (own cart only)
    myCart: Cart!

    # Orders — All roles (scoped by role)
    orders: [Order!]!
    order(id: ID!): Order!

    # Payments — All roles (scoped by role)
    payments: [Payment!]!
    paymentMethods: [PaymentMethod!]!
  }

  # ── Mutations ──────────────────────────────────────────────────────────────

  type Mutation {
    # Auth
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!):       AuthPayload!
    logout:                          Boolean!
    refreshAccessToken(refreshToken: String!): AuthPayload!
    changePassword(oldPassword: String!, newPassword: String!): Boolean!

    # Restaurants — Admin only
    createRestaurant(input: CreateRestaurantInput!):               Restaurant!
    updateRestaurant(id: ID!, name: String, description: String):  Restaurant!
    addMenuItem(restaurantId: ID!, input: AddMenuItemInput!):      MenuItem!
    updateMenuItem(id: ID!, input: UpdateMenuItemInput!):          MenuItem!

    # Cart — All roles
    addToCart(menuItemId: ID!, quantity: Int!):       Cart!
    updateCartItem(cartItemId: ID!, quantity: Int!):  Cart!
    removeFromCart(cartItemId: ID!):                  Cart!
    clearCart:                                        Cart!

    # Orders
    createOrder:                                                    Order!  # All roles
    cancelOrder(id: ID!):                                          Order!  # Admin & Manager
    updateOrderStatus(id: ID!, status: OrderStatus!):              Order!  # Admin & Manager

    # Payments
    checkout(orderId: ID!, paymentMethodId: ID!):                       Payment!       # Admin & Manager
    addPaymentMethod(input: AddPaymentMethodInput!):                     PaymentMethod! # Admin only
    updatePaymentMethod(id: ID!, input: UpdatePaymentMethodInput!):      PaymentMethod! # Admin only
    deletePaymentMethod(id: ID!):                                        DeleteResult!  # Admin only

    # Users — Admin only
    updateUserRole(userId: ID!, role: Role!): User!
  }
`;

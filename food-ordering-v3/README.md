# 🍽️ Food Ordering App — Backend

Role-based food ordering backend in **plain JavaScript** using **Express**, **Apollo Server (GraphQL)**, and **Prisma + PostgreSQL**.

---

## 📁 Project Structure

```
food-ordering-app/
├── prisma/
│   ├── schema.prisma          # DB schema (User, Restaurant, MenuItem, Cart, Order, Payment)
│   └── seed.js                # Mock data — 4 restaurants, 16 menu items, 5 users
├── src/
│   ├── controllers/           # GraphQL resolvers, one file per domain
│   │   ├── user.controller.js
│   │   ├── restaurant.controller.js
│   │   ├── cart.controller.js
│   │   ├── order.controller.js
│   │   └── payment.controller.js
│   ├── db/
│   │   └── index.js           # Prisma singleton + connectDB()
│   ├── graphql/
│   │   ├── schema.js          # Full GraphQL SDL (typeDefs)
│   │   ├── resolvers.js       # Merges all controller resolvers
│   │   └── context.js         # Builds { currentUser, db, req } from JWT
│   ├── middlewares/
│   │   ├── auth.middleware.js # verifyJWT → req.user (used by REST routes)
│   │   └── rbac.middleware.js # authorizeRoles(), enforceCountryScope()
│   ├── models/
│   │   ├── user.model.js      # generateTokens, hashPassword, sanitizeUser
│   │   └── order.model.js     # buildOrderScope, orderInclude, calculateTotal
│   ├── routes/
│   │   └── user.routes.js     # REST: /api/v1/auth — login/register/logout/refresh
│   ├── utils/
│   │   ├── ApiError.js        # Custom error class with statusCode
│   │   ├── ApiResponse.js     # Standardised response wrapper
│   │   ├── asyncHandler.js    # Promise error catcher for Express
│   │   └── resolverGuards.js  # requireAuth, requireRoles, requireCountryAccess
│   ├── constant.js            # Role, Country, OrderStatus enums + COOKIE_OPTIONS
│   └── app.js                 # Express + Apollo bootstrap
├── .env.example
├── .gitignore
├── nodemon.json
└── package.json
```

---

## 🚀 Setup

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
# Fill in DATABASE_URL and JWT secrets

# 3. Migrate DB
npm run prisma:migrate    # name it "init"

# 4. Generate Prisma client
npm run prisma:generate

# 5. Seed mock data
npm run prisma:seed

# 6. Start
npm run dev
```

Endpoints:
- **GraphQL** → `http://localhost:8000/graphql`
- **REST Auth** → `http://localhost:8000/api/v1/auth`
- **Health** → `http://localhost:8000/health`

---

## 👥 Role-Based Access Control

| Feature                     | Admin | Manager | Member |
|-----------------------------|:-----:|:-------:|:------:|
| View restaurants & menus    | ✅    | ✅ *    | ✅ *   |
| Create an order             | ✅    | ✅      | ✅     |
| Checkout & pay              | ✅    | ✅      | ❌     |
| Cancel an order             | ✅    | ✅      | ❌     |
| Update order status         | ✅    | ✅      | ❌     |
| Add / modify payment methods| ✅    | ❌      | ❌     |
| Manage restaurants & menus  | ✅    | ❌      | ❌     |
| View / manage users         | ✅    | ✅ *    | ❌     |
| Change user roles           | ✅    | ❌      | ❌     |

\* Country-scoped — only sees data for their assigned country (Extension / Re-BAC).

---

## 🔑 Test Accounts (password: `password123`)

| Role              | Email                       |
|-------------------|-----------------------------|
| Admin  (India)    | admin@food.com              |
| Manager (India)   | manager.india@food.com      |
| Manager (America) | manager.america@food.com    |
| Member (India)    | member.india@food.com       |
| Member (America)  | member.america@food.com     |

---

## 📡 API

### REST — Auth (cookie-based)

| Method | Endpoint                      | Description          |
|--------|-------------------------------|----------------------|
| POST   | /api/v1/auth/register         | Register, set cookies|
| POST   | /api/v1/auth/login            | Login, set cookies   |
| POST   | /api/v1/auth/logout           | Clear cookies        |
| POST   | /api/v1/auth/refresh-token    | Rotate tokens        |

### GraphQL — All other operations

Pass token via cookie or `Authorization: Bearer <token>` header.

**Auth**
```graphql
mutation { login(input: { email: "admin@food.com", password: "password123" }) { accessToken user { id name role } } }
mutation { register(input: { name: "X", email: "x@x.com", password: "pass", country: INDIA }) { accessToken } }
```

**Restaurants**
```graphql
query { restaurants { id name country menuItems { id name price } } }
query { menuItems(restaurantId: "...") { id name price category } }
mutation { createRestaurant(input: { name: "X", country: INDIA }) { id } }         # Admin
mutation { addMenuItem(restaurantId: "...", input: { name: "X", price: 100, category: "Mains" }) { id } }
```

**Cart**
```graphql
query  { myCart { items { id quantity menuItem { name price } } } }
mutation { addToCart(menuItemId: "...", quantity: 2) { items { id quantity } } }
mutation { updateCartItem(cartItemId: "...", quantity: 3) { items { id quantity } } }
mutation { removeFromCart(cartItemId: "...") { items { id } } }
mutation { clearCart { items { id } } }
```

**Orders**
```graphql
mutation { createOrder { id status totalAmount items { quantity unitPrice menuItem { name } } } }
query    { orders { id status totalAmount restaurant { name } } }
mutation { cancelOrder(id: "...") { id status } }                                    # Admin / Manager
mutation { updateOrderStatus(id: "...", status: DELIVERED) { id status } }           # Admin / Manager
```

**Payments**
```graphql
mutation { checkout(orderId: "...", paymentMethodId: "...") { id amount status } }  # Admin / Manager
mutation { addPaymentMethod(input: { type: "card", details: "**** 4242" }) { id } } # Admin
mutation { deletePaymentMethod(id: "...") { success message } }                     # Admin
query    { payments { id amount status order { id } } }
query    { paymentMethods { id type details isDefault } }
```

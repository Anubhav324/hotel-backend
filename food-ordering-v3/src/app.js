import "dotenv/config";
import express          from "express";
import cors             from "cors";
import cookieParser     from "cookie-parser";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express";

import { connectDB }  from "./db/index.js";
import { typeDefs }   from "./graphql/schema.js";
import { resolvers }  from "./graphql/resolvers.js";
import { buildContext } from "./graphql/context.js";
import userRoutes     from "./routes/user.routes.js";

const app  = express();
const PORT = process.env.PORT || 8000;

// ── Global Middleware ─────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CORS_ORIGIN || "*", credentials: true }));
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

// ── REST Routes (auth cookie endpoints) ──────────────────────────────────────
app.use("/api/v1/auth", userRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
app.get("/health", (_, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);

// ── Global REST Error Handler ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
  const status  = err.statusCode || 500;
  const message = err.message    || "Internal Server Error";
  if (process.env.NODE_ENV === "development") console.error(err.stack);
  res.status(status).json({
    success: false,
    statusCode: status,
    message,
    errors: err.errors || [],
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// ── Bootstrap ────────────────────────────────────────────────────────────────
async function bootstrap() {
  await connectDB();

  const apollo = new ApolloServer({ typeDefs, resolvers });
  await apollo.start();

  // Mount GraphQL at /graphql — Apollo Studio / Sandbox available in dev
  app.use(
    "/graphql",
    expressMiddleware(apollo, { context: buildContext })
  );

  app.listen(PORT, () => {
    console.log(`🚀 Server  → http://localhost:${PORT}`);
    console.log(`🔮 GraphQL → http://localhost:${PORT}/graphql`);
    console.log(`🔑 Auth    → http://localhost:${PORT}/api/v1/auth`);
  });
}

bootstrap();

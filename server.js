import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import errorHandler from "./src/middlewares/errorHandler.js";
import authRoutes from "./src/modules/auth/auth.routes.js";
import restaurantRoutes from "./src/modules/restaurant/restaurant.routes.js";
import foodItemRoutes from "./src/modules/food-items/food-items.routes.js";
import orderRoutes from "./src/modules/orders/orders.routes.js";
import searchRoutes from "./src/modules/search/search.routes.js";
import adminRoutes from "./src/modules/admin/admin.routes.js";

import deliveryRoutes from "./src/modules/delivery/delivery.routes.js";

const app = express();

// ── Security & Logging ──
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000", credentials: true }));
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));

// ── Global rate limiter ──
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: "Too many requests. Please try again later." },
  })
);

// ── Body parsers ──
app.use("/api/v1/orders/webhook", express.raw({ type: "application/json" }));
app.use(express.json());

// ── Routes ──
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/restaurants", restaurantRoutes);
app.use("/api/v1/food-items", foodItemRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/search", searchRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/delivery", deliveryRoutes);

// ── Health check ──
app.get("/api/health", (req, res) =>
  res.json({ success: true, message: "Server is running.", env: process.env.NODE_ENV })
);

// ── 404 ──
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` })
);

// ── Global error handler ──
app.use(errorHandler);

// ── Start ──
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

export default app;

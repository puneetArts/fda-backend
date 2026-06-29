import { Router } from "express";
import express from "express";
import { checkout, dummyPayCheckout, codCheckout, razorpayWebhook, getOrderHistory, getActiveRestaurantOrders, updateOrderStatus, getOrderById } from "./orders.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

router.post("/checkout", protect, restrictTo("CUSTOMER", "PARTNER", "ADMIN"), checkout);
router.post("/checkout/dummy-pay", protect, dummyPayCheckout);
router.post("/checkout/cod", protect, codCheckout);
router.post("/webhook", express.raw({ type: "application/json" }), razorpayWebhook);
router.get("/history", protect, getOrderHistory);
router.get("/restaurant/:restaurantId/active", protect, restrictTo("PARTNER"), getActiveRestaurantOrders);
router.get("/:orderId", protect, getOrderById);
router.patch("/:orderId/status", protect, restrictTo("PARTNER", "ADMIN"), updateOrderStatus);

export default router;

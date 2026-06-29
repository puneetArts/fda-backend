import { Router } from "express";
import { register, getProfile, updateProfile, toggleOnline, getAvailableOrders, acceptOrder, rejectOrder, getActiveDelivery, markDelivered, confirmCodPaid, getEarnings } from "./delivery.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

// Registration — only needs protect (role assigned during register)
router.post("/register", protect, register);

router.use(protect, restrictTo("DELIVERY_PARTNER"));

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.patch("/toggle-online", toggleOnline);
router.get("/orders/available", getAvailableOrders);
router.get("/orders/active", getActiveDelivery);
router.post("/orders/:orderId/accept", acceptOrder);
router.post("/orders/:orderId/reject", rejectOrder);
router.patch("/orders/:orderId/delivered", markDelivered);
router.patch("/orders/:orderId/cod-paid", confirmCodPaid);
router.get("/earnings", getEarnings);

export default router;

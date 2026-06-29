import { Router } from "express";
import { requestOTP, verifyOTPHandler, refreshToken, partnerUpgrade, deliveryPartnerUpgrade, getMe, logout, updateProfile } from "./auth.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

router.post("/request-otp", requestOTP);
router.post("/verify-otp", verifyOTPHandler);
router.post("/refresh-token", refreshToken);
router.post("/partner-upgrade", protect, restrictTo("CUSTOMER"), partnerUpgrade);
router.post("/delivery-partner-upgrade", protect, deliveryPartnerUpgrade);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

export default router;

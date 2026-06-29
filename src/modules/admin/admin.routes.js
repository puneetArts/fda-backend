import { Router } from "express";
import { getAnalytics, getAllRestaurants, approveRestaurant, suspendRestaurant, getAllUsers, toggleUserStatus, getDeliveryPartners, approveDeliveryPartner, suspendDeliveryPartner, getRestaurantAnalytics, getDeliveryPartnerAnalytics, approveDeliveryPartnerUpdate, rejectDeliveryPartnerUpdate } from "./admin.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

router.use(protect, restrictTo("ADMIN"));

router.get("/analytics", getAnalytics);
router.get("/restaurants", getAllRestaurants);
router.get("/restaurants/:id/analytics", getRestaurantAnalytics);
router.patch("/restaurants/:id/approve", approveRestaurant);
router.patch("/restaurants/:id/suspend", suspendRestaurant);
router.get("/users", getAllUsers);
router.patch("/users/:id/status", toggleUserStatus);
router.get("/delivery-partners", getDeliveryPartners);
router.get("/delivery-partners/:id/analytics", getDeliveryPartnerAnalytics);
router.patch("/delivery-partners/:id/approve", approveDeliveryPartner);
router.patch("/delivery-partners/:id/suspend", suspendDeliveryPartner);
router.patch("/delivery-partners/:id/approve-update", approveDeliveryPartnerUpdate);
router.patch("/delivery-partners/:id/reject-update", rejectDeliveryPartnerUpdate);

export default router;

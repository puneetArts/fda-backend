import { Router } from "express";
import { createRestaurant, getRestaurant, updateRestaurant, toggleStatus, getMyRestaurant, getMyRestaurants, getRestaurantAnalytics, getAllRestaurants } from "./restaurant.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

router.get("/", getAllRestaurants);
router.get("/my", protect, restrictTo("PARTNER"), getMyRestaurant);
router.get("/my/all", protect, restrictTo("PARTNER"), getMyRestaurants);
router.get("/:restaurantId", getRestaurant);
router.get("/:restaurantId/analytics", protect, restrictTo("PARTNER"), getRestaurantAnalytics);
router.post("/", protect, restrictTo("PARTNER"), createRestaurant);
router.put("/:restaurantId", protect, restrictTo("PARTNER"), updateRestaurant);
router.patch("/:restaurantId/status", protect, restrictTo("PARTNER"), toggleStatus);

export default router;

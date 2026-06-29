import { Router } from "express";
import { addItem, getMenu, updateItem, deleteItem } from "./food-items.controller.js";
import { protect, restrictTo } from "../../middlewares/auth.js";

const router = Router();

router.get("/restaurants/:restaurantId/menu", getMenu);
router.post("/", protect, restrictTo("PARTNER"), addItem);
router.put("/:itemId", protect, restrictTo("PARTNER"), updateItem);
router.delete("/:itemId", protect, restrictTo("PARTNER"), deleteItem);

export default router;

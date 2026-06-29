import * as foodItemsService from "./food-items.service.js";
import { sendSuccess } from "../../utils/response.js";

const getMenu = async (req, res, next) => {
  try {
    const items = await foodItemsService.getMenu(req.params.restaurantId);
    sendSuccess(res, 200, "Menu fetched.", { items });
  } catch (err) { next(err); }
};

const addItem = async (req, res, next) => {
  try {
    const item = await foodItemsService.addItem(req.user.id, req.body);
    sendSuccess(res, 201, "Food item added.", { item });
  } catch (err) { next(err); }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await foodItemsService.updateItem(req.params.itemId, req.user.id, req.body);
    sendSuccess(res, 200, "Food item updated.", { item });
  } catch (err) { next(err); }
};

const deleteItem = async (req, res, next) => {
  try {
    await foodItemsService.deleteItem(req.params.itemId, req.user.id);
    sendSuccess(res, 200, "Food item removed from menu.", {});
  } catch (err) { next(err); }
};

export { getMenu, addItem, updateItem, deleteItem };

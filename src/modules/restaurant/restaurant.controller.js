import * as restaurantService from "./restaurant.service.js";
import { sendSuccess } from "../../utils/response.js";

const getAllRestaurants = async (req, res, next) => {
  try {
    const restaurants = await restaurantService.listRestaurants(req.query);
    sendSuccess(res, 200, "Restaurants fetched.", { restaurants });
  } catch (err) { next(err); }
};

const getRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.findRestaurantById(req.params.restaurantId);
    sendSuccess(res, 200, "Restaurant fetched.", { restaurant });
  } catch (err) { next(err); }
};

const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.findMyRestaurant(req.user.id);
    sendSuccess(res, 200, "Restaurant fetched.", { restaurant });
  } catch (err) { next(err); }
};

const getMyRestaurants = async (req, res, next) => {
  try {
    const restaurants = await restaurantService.findMyRestaurants(req.user.id);
    sendSuccess(res, 200, "Restaurants fetched.", { restaurants });
  } catch (err) { next(err); }
};

const getRestaurantAnalytics = async (req, res, next) => {
  try {
    const data = await restaurantService.getRestaurantAnalytics(req.params.restaurantId, req.user.id);
    sendSuccess(res, 200, "Analytics fetched.", data);
  } catch (err) { next(err); }
};

const createRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.createRestaurant(req.user.id, req.body);
    sendSuccess(res, 201, "Restaurant created. Pending admin approval.", { restaurant });
  } catch (err) { next(err); }
};

const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.updateRestaurant(req.params.restaurantId, req.user.id, req.body);
    sendSuccess(res, 200, "Restaurant updated.", { restaurant });
  } catch (err) { next(err); }
};

const toggleStatus = async (req, res, next) => {
  try {
    const updated = await restaurantService.toggleRestaurantStatus(req.params.restaurantId, req.user.id);
    sendSuccess(res, 200, `Restaurant is now ${updated.isActive ? "open" : "closed"}.`, { isActive: updated.isActive });
  } catch (err) { next(err); }
};

export { getAllRestaurants, getRestaurant, getMyRestaurant, getMyRestaurants, getRestaurantAnalytics, createRestaurant, updateRestaurant, toggleStatus };

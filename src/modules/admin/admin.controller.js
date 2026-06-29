import * as adminService from "./admin.service.js";
import { sendSuccess } from "../../utils/response.js";

const getAnalytics = async (req, res, next) => {
  try {
    const data = await adminService.getAnalytics();
    sendSuccess(res, 200, "Analytics fetched.", data);
  } catch (err) { next(err); }
};

const getRestaurantAnalytics = async (req, res, next) => {
  try {
    const data = await adminService.getRestaurantAnalytics(req.params.id);
    sendSuccess(res, 200, "Restaurant analytics fetched.", data);
  } catch (err) { next(err); }
};

const getAllRestaurants = async (req, res, next) => {
  try {
    const { approved, page = 1 } = req.query;
    const data = await adminService.listAllRestaurants({ approved, page: parseInt(page) });
    sendSuccess(res, 200, "Restaurants fetched.", data);
  } catch (err) { next(err); }
};

const approveRestaurant = async (req, res, next) => {
  try {
    const restaurant = await adminService.approveRestaurant(req.params.id);
    sendSuccess(res, 200, "Restaurant approved.", { restaurant });
  } catch (err) { next(err); }
};

const suspendRestaurant = async (req, res, next) => {
  try {
    const restaurant = await adminService.suspendRestaurant(req.params.id);
    sendSuccess(res, 200, "Restaurant suspended.", { restaurant });
  } catch (err) { next(err); }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { role, page = 1 } = req.query;
    const data = await adminService.listAllUsers({ role, page: parseInt(page) });
    sendSuccess(res, 200, "Users fetched.", data);
  } catch (err) { next(err); }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const updated = await adminService.toggleUserStatus(req.params.id);
    sendSuccess(res, 200, `User ${updated.isActive ? "activated" : "deactivated"}.`, { isActive: updated.isActive });
  } catch (err) { next(err); }
};

const getDeliveryPartners = async (req, res, next) => {
  try {
    const partners = await adminService.listDeliveryPartners();
    sendSuccess(res, 200, "Delivery partners fetched.", { partners });
  } catch (err) { next(err); }
};

const getDeliveryPartnerAnalytics = async (req, res, next) => {
  try {
    const data = await adminService.getDeliveryPartnerAnalytics(req.params.id);
    sendSuccess(res, 200, "Delivery partner analytics fetched.", data);
  } catch (err) { next(err); }
};

const approveDeliveryPartner = async (req, res, next) => {
  try {
    const partner = await adminService.approveDeliveryPartner(req.params.id);
    sendSuccess(res, 200, "Delivery partner approved.", { partner });
  } catch (err) { next(err); }
};

const suspendDeliveryPartner = async (req, res, next) => {
  try {
    const partner = await adminService.suspendDeliveryPartner(req.params.id);
    sendSuccess(res, 200, "Delivery partner suspended.", { partner });
  } catch (err) { next(err); }
};

const approveDeliveryPartnerUpdate = async (req, res, next) => {
  try {
    const partner = await adminService.approveDeliveryPartnerUpdate(req.params.id);
    sendSuccess(res, 200, "Delivery partner update approved.", { partner });
  } catch (err) { next(err); }
};

const rejectDeliveryPartnerUpdate = async (req, res, next) => {
  try {
    const partner = await adminService.rejectDeliveryPartnerUpdate(req.params.id);
    sendSuccess(res, 200, "Delivery partner update rejected.", { partner });
  } catch (err) { next(err); }
};

export {
  getAnalytics,
  getRestaurantAnalytics,
  getAllRestaurants,
  approveRestaurant,
  suspendRestaurant,
  getAllUsers,
  toggleUserStatus,
  getDeliveryPartners,
  getDeliveryPartnerAnalytics,
  approveDeliveryPartner,
  suspendDeliveryPartner,
  approveDeliveryPartnerUpdate,
  rejectDeliveryPartnerUpdate,
};

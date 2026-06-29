import * as deliveryService from "./delivery.service.js";
import { sendSuccess } from "../../utils/response.js";

const register = async (req, res, next) => {
  try {
    const partner = await deliveryService.registerDeliveryPartner(req.user.id, req.body);
    sendSuccess(res, 200, "Registration saved.", { partner });
  } catch (err) { next(err); }
};

const getProfile = async (req, res, next) => {
  try {
    const profile = await deliveryService.getOrCreateProfile(req.user.id);
    sendSuccess(res, 200, "Profile fetched.", { profile });
  } catch (err) { next(err); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { vehicleType, vehicleNumber } = req.body;
    const profile = await deliveryService.updateProfile(req.user.id, { vehicleType, vehicleNumber });
    sendSuccess(res, 200, "Profile updated.", { profile });
  } catch (err) { next(err); }
};

const toggleOnline = async (req, res, next) => {
  try {
    const profile = await deliveryService.toggleOnline(req.user.id);
    sendSuccess(res, 200, `You are now ${profile.isOnline ? "online" : "offline"}.`, { isOnline: profile.isOnline });
  } catch (err) { next(err); }
};

const getAvailableOrders = async (req, res, next) => {
  try {
    const orders = await deliveryService.getAvailableOrders(req.user.id);
    sendSuccess(res, 200, "Available orders fetched.", { orders });
  } catch (err) { next(err); }
};

const acceptOrder = async (req, res, next) => {
  try {
    const order = await deliveryService.acceptOrder(req.params.orderId, req.user.id);
    sendSuccess(res, 200, "Order accepted.", { order });
  } catch (err) { next(err); }
};

const rejectOrder = async (req, res, next) => {
  try {
    const result = await deliveryService.rejectOrder(req.params.orderId, req.user.id);
    sendSuccess(res, 200, "Order rejected.", result);
  } catch (err) { next(err); }
};

const getActiveDelivery = async (req, res, next) => {
  try {
    const order = await deliveryService.getActiveDelivery(req.user.id);
    sendSuccess(res, 200, "Active delivery fetched.", { order });
  } catch (err) { next(err); }
};

const markDelivered = async (req, res, next) => {
  try {
    const order = await deliveryService.markDelivered(req.params.orderId, req.user.id);
    sendSuccess(res, 200, "Order marked as delivered.", { order });
  } catch (err) { next(err); }
};

const confirmCodPaid = async (req, res, next) => {
  try {
    const order = await deliveryService.confirmCodPaid(req.params.orderId, req.user.id);
    sendSuccess(res, 200, "COD payment confirmed.", { order });
  } catch (err) { next(err); }
};

const getEarnings = async (req, res, next) => {
  try {
    const data = await deliveryService.getEarnings(req.user.id);
    sendSuccess(res, 200, "Earnings fetched.", data);
  } catch (err) { next(err); }
};

export { register, getProfile, updateProfile, toggleOnline, getAvailableOrders, acceptOrder, rejectOrder, getActiveDelivery, markDelivered, confirmCodPaid, getEarnings };

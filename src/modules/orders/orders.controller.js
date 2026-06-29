import * as ordersService from "./orders.service.js";
import { sendSuccess, sendError } from "../../utils/response.js";

const checkout = async (req, res, next) => {
  try {
    const { idempotencyKey } = req.body;
    if (!idempotencyKey) return sendError(res, 400, "idempotencyKey is required.");
    const result = await ordersService.createCheckout({ ...req.body, userId: req.user.id });
    if (result.duplicate) return sendSuccess(res, 200, "Order already placed.", { order: result.order });
    sendSuccess(res, 201, "Order created. Proceed to payment.", {
      orderId: result.order.id,
      razorpayOrderId: result.razorpayOrderId,
      amount: result.totalAmount,
      currency: "INR",
    });
  } catch (err) { next(err); }
};

const dummyPayCheckout = async (req, res, next) => {
  try {
    const { idempotencyKey } = req.body;
    if (!idempotencyKey) return sendError(res, 400, "idempotencyKey is required.");
    const result = await ordersService.createDummyPaidOrder({ ...req.body, userId: req.user.id });
    if (result.duplicate) return sendSuccess(res, 200, "Order already placed.", { order: result.order });
    sendSuccess(res, 201, "Order placed successfully.", { order: result.order });
  } catch (err) { next(err); }
};

const codCheckout = async (req, res, next) => {
  try {
    const { idempotencyKey } = req.body;
    if (!idempotencyKey) return sendError(res, 400, "idempotencyKey is required.");
    const result = await ordersService.createCodOrder({ ...req.body, userId: req.user.id });
    if (result.duplicate) return sendSuccess(res, 200, "Order already placed.", { order: result.order });
    sendSuccess(res, 201, "Order placed successfully.", { order: result.order });
  } catch (err) { next(err); }
};

const razorpayWebhook = async (req, res, next) => {
  try {
    await ordersService.handleWebhook(req.body, req.headers["x-razorpay-signature"]);
    res.json({ received: true });
  } catch (err) { next(err); }
};

const getOrderHistory = async (req, res, next) => {
  try {
    const orders = await ordersService.getOrderHistory(req.user.id);
    sendSuccess(res, 200, "Order history fetched.", { orders });
  } catch (err) { next(err); }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await ordersService.getOrderById(req.params.orderId, req.user);
    sendSuccess(res, 200, "Order fetched.", { order });
  } catch (err) { next(err); }
};

const getActiveRestaurantOrders = async (req, res, next) => {
  try {
    const orders = await ordersService.getActiveRestaurantOrders(req.params.restaurantId, req.user.id);
    sendSuccess(res, 200, "Active orders fetched.", { orders });
  } catch (err) { next(err); }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await ordersService.updateOrderStatus(req.params.orderId, req.body.status);
    sendSuccess(res, 200, "Order status updated.", { order });
  } catch (err) { next(err); }
};

export { checkout, dummyPayCheckout, codCheckout, razorpayWebhook, getOrderHistory, getOrderById, getActiveRestaurantOrders, updateOrderStatus };

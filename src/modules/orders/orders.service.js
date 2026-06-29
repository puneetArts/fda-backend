import crypto from "crypto";
import Razorpay from "razorpay";
import prisma from "../../config/prisma.js";
import { notificationQueue } from "../../config/queue.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const VALID_TRANSITIONS = {
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY_FOR_PICKUP", "CANCELLED"],
  READY_FOR_PICKUP: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

const createCheckout = async ({ userId, restaurantId, items, deliveryAddress, idempotencyKey }) => {
  const existing = await prisma.order.findUnique({ where: { idempotencyKey } });
  if (existing) return { duplicate: true, order: existing };

  let totalAmount = 0;
  const lineItems = [];

  for (const item of items) {
    const foodItem = await prisma.foodItem.findUnique({ where: { id: item.itemId } });
    if (!foodItem || !foodItem.isAvailable) {
      const err = new Error(`Item ${item.itemId} is unavailable.`);
      err.statusCode = 400;
      throw err;
    }
    if (foodItem.restaurantId !== restaurantId) {
      const err = new Error("All items must be from the same restaurant.");
      err.statusCode = 400;
      throw err;
    }
    totalAmount += foodItem.price * item.qty;
    lineItems.push({
      foodItemId: foodItem.id,
      quantity: item.qty,
      historicalPrice: foodItem.price,
      itemName: foodItem.name,
    });
  }

  const razorpayOrder = await razorpay.orders.create({
    amount: totalAmount,
    currency: "INR",
    receipt: idempotencyKey,
  });

  const order = await prisma.order.create({
    data: {
      userId,
      restaurantId,
      totalAmount,
      idempotencyKey,
      razorpayOrderId: razorpayOrder.id,
      deliveryAddress,
      lineItems: { create: lineItems },
    },
    include: { lineItems: true },
  });

  return { duplicate: false, order, razorpayOrderId: razorpayOrder.id, totalAmount };
};

const createDummyPaidOrder = async ({ userId, restaurantId, items, deliveryAddress, idempotencyKey }) => {
  const existing = await prisma.order.findUnique({ where: { idempotencyKey } });
  if (existing) return { duplicate: true, order: existing };

  let totalAmount = 0;
  const lineItems = [];

  for (const item of items) {
    const foodItem = await prisma.foodItem.findUnique({ where: { id: item.itemId } });
    if (!foodItem || !foodItem.isAvailable) {
      const err = new Error(`Item ${item.itemId} is unavailable.`);
      err.statusCode = 400;
      throw err;
    }
    if (foodItem.restaurantId !== restaurantId) {
      const err = new Error("All items must be from the same restaurant.");
      err.statusCode = 400;
      throw err;
    }
    totalAmount += foodItem.price * item.qty;
    lineItems.push({
      foodItemId: foodItem.id,
      quantity: item.qty,
      historicalPrice: foodItem.price,
      itemName: foodItem.name,
    });
  }

  const order = await prisma.order.create({
    data: {
      userId,
      restaurantId,
      totalAmount,
      idempotencyKey,
      status: "ACCEPTED",
      paymentStatus: "PAID",
      paymentId: `dummy_pay_${Date.now()}`,
      deliveryAddress,
      lineItems: { create: lineItems },
    },
    include: { lineItems: true, restaurant: { select: { name: true, city: true } } },
  });

  return { duplicate: false, order, totalAmount };
};

const createCodOrder = async ({ userId, restaurantId, items, deliveryAddress, idempotencyKey }) => {
  const existing = await prisma.order.findUnique({ where: { idempotencyKey } });
  if (existing) return { duplicate: true, order: existing };

  let totalAmount = 0;
  const lineItems = [];

  for (const item of items) {
    const foodItem = await prisma.foodItem.findUnique({ where: { id: item.itemId } });
    if (!foodItem || !foodItem.isAvailable) {
      const err = new Error(`Item ${item.itemId} is unavailable.`);
      err.statusCode = 400;
      throw err;
    }
    if (foodItem.restaurantId !== restaurantId) {
      const err = new Error("All items must be from the same restaurant.");
      err.statusCode = 400;
      throw err;
    }
    totalAmount += foodItem.price * item.qty;
    lineItems.push({
      foodItemId: foodItem.id,
      quantity: item.qty,
      historicalPrice: foodItem.price,
      itemName: foodItem.name,
    });
  }

  const order = await prisma.order.create({
    data: {
      userId,
      restaurantId,
      totalAmount,
      idempotencyKey,
      status: "ACCEPTED",
      paymentStatus: "PENDING",
      deliveryAddress,
      lineItems: { create: lineItems },
    },
    include: { lineItems: true, restaurant: { select: { name: true, city: true } } },
  });

  return { duplicate: false, order, totalAmount };
};

const handleWebhook = async (rawBody, signature) => {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSignature) {
    const err = new Error("Invalid webhook signature.");
    err.statusCode = 400;
    throw err;
  }

  const event = JSON.parse(rawBody);

  if (event.event === "payment.captured") {
    const { order_id: razorpayOrderId, id: paymentId } = event.payload.payment.entity;
    const order = await prisma.order.update({
      where: { razorpayOrderId },
      data: { status: "ACCEPTED", paymentStatus: "PAID", paymentId },
      include: { user: true },
    });
    await notificationQueue.add({ type: "ORDER_PLACED", phone: order.user.phone, data: { orderId: order.id } });
  }

  if (event.event === "payment.failed") {
    const { order_id: razorpayOrderId } = event.payload.payment.entity;
    await prisma.order.update({
      where: { razorpayOrderId },
      data: { status: "CANCELLED", paymentStatus: "FAILED" },
    });
  }
};

const getOrderHistory = async (userId) => {
  return prisma.order.findMany({
    where: { userId },
    include: { restaurant: { select: { name: true, city: true } }, lineItems: true },
    orderBy: { createdAt: "desc" },
  });
};

const getOrderById = async (orderId, requestingUser) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: { select: { name: true, city: true } }, lineItems: true },
  });
  if (!order) {
    const err = new Error("Order not found.");
    err.statusCode = 404;
    throw err;
  }
  if (order.userId !== requestingUser.id && !requestingUser.roles.includes("ADMIN")) {
    const err = new Error("Not authorized to view this order.");
    err.statusCode = 403;
    throw err;
  }
  return order;
};

const getActiveRestaurantOrders = async (restaurantId, ownerId) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { id: restaurantId, ownerId } });
  if (!restaurant) {
    const err = new Error("Not authorized.");
    err.statusCode = 403;
    throw err;
  }
  return prisma.order.findMany({
    where: { restaurantId, status: { in: ["ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"] } },
    include: { user: { select: { name: true, phone: true } }, lineItems: true },
    orderBy: { createdAt: "asc" },
  });
};

const updateOrderStatus = async (orderId, newStatus) => {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { user: true } });
  if (!order) {
    const err = new Error("Order not found.");
    err.statusCode = 404;
    throw err;
  }

  const allowed = VALID_TRANSITIONS[order.status];
  if (!allowed || !allowed.includes(newStatus)) {
    const err = new Error(`Cannot transition from ${order.status} to ${newStatus}.`);
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.order.update({ where: { id: orderId }, data: { status: newStatus } });
  await notificationQueue.add({
    type: "ORDER_STATUS_UPDATE",
    phone: order.user.phone,
    data: { orderId: order.id, status: newStatus },
  });
  return updated;
};

export { createCheckout, createCodOrder, createDummyPaidOrder, handleWebhook, getOrderHistory, getOrderById, getActiveRestaurantOrders, updateOrderStatus };

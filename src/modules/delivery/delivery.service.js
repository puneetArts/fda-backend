import prisma from "../../config/prisma.js";

const DELIVERY_FEE_PAISE = 2500; // ₹25 per delivery

// Full registration (Step 1 + Step 2 combined or individual)
const registerDeliveryPartner = async (userId, data) => {
  const { firstName, lastName, gender, aadhaarNumber, panNumber, city, workArea, fuelType, vehicleType, vehicleNumber } = data;

  // Ensure user has DELIVERY_PARTNER role
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user.roles.includes("DELIVERY_PARTNER")) {
    await prisma.user.update({
      where: { id: userId },
      data: { roles: { set: [...user.roles, "DELIVERY_PARTNER"] } },
    });
  }

  const partner = await prisma.deliveryPartner.upsert({
    where: { userId },
    update: { firstName, lastName, gender, aadhaarNumber, panNumber, city, workArea, fuelType, vehicleType, vehicleNumber },
    create: { userId, firstName, lastName, gender, aadhaarNumber, panNumber, city, workArea, fuelType, vehicleType, vehicleNumber },
    include: { user: { select: { id: true, name: true, phone: true, roles: true } } },
  });
  return partner;
};

// Register or fetch delivery partner profile
const getOrCreateProfile = async (userId) => {
  let profile = await prisma.deliveryPartner.findUnique({
    where: { userId },
    include: { user: { select: { id: true, name: true, phone: true } } },
  });
  if (!profile) {
    profile = await prisma.deliveryPartner.create({
      data: { userId },
      include: { user: { select: { id: true, name: true, phone: true } } },
    });
  }
  return profile;
};

const updateProfile = async (userId, data) => {
  const {
    vehicleType,
    vehicleNumber,
    fuelType,
    ...directFields
  } = data || {};

  const updateData = { ...directFields };

  // Vehicle changes require admin approval — store as pending updates.
  if (vehicleType || vehicleNumber || fuelType) {
    if (vehicleType) updateData.pendingVehicleType = vehicleType;
    if (vehicleNumber) updateData.pendingVehicleNumber = vehicleNumber;
    if (fuelType) updateData.pendingFuelType = fuelType;
    updateData.pendingUpdatedAt = new Date();
  }

  return prisma.deliveryPartner.update({
    where: { userId },
    data: updateData,
    include: { user: { select: { id: true, name: true, phone: true } } },
  });
};

// Toggle online/offline
const toggleOnline = async (userId) => {
  const profile = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!profile) {
    const err = new Error("Delivery partner profile not found.");
    err.statusCode = 404;
    throw err;
  }
  if (!profile.isApproved) {
    const err = new Error("Your account is pending approval.");
    err.statusCode = 403;
    throw err;
  }
  return prisma.deliveryPartner.update({
    where: { userId },
    data: { isOnline: !profile.isOnline },
  });
};

// Get available orders (READY_FOR_PICKUP, no partner assigned)
const getAvailableOrders = async (userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  const city = partner?.city || undefined;

  return prisma.order.findMany({
    where: {
      status: "READY_FOR_PICKUP",
      deliveryPartnerId: null,
      ...(city ? { restaurant: { city } } : {}),
    },
    include: {
      restaurant: { select: { name: true, address: true, city: true, latitude: true, longitude: true } },
      lineItems: { select: { itemName: true, quantity: true } },
    },
    orderBy: { createdAt: "asc" },
  });
};

// Accept an order
const acceptOrder = async (orderId, userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!partner?.isApproved) {
    const err = new Error("Not approved to accept deliveries.");
    err.statusCode = 403;
    throw err;
  }

  // Check partner doesn't already have an active delivery
  const active = await prisma.order.findFirst({
    where: { deliveryPartnerId: partner.id, status: { in: ["OUT_FOR_DELIVERY"] } },
  });
  if (active) {
    const err = new Error("Complete your current delivery before accepting a new one.");
    err.statusCode = 400;
    throw err;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "READY_FOR_PICKUP" || order.deliveryPartnerId) {
    const err = new Error("Order is no longer available.");
    err.statusCode = 400;
    throw err;
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { deliveryPartnerId: partner.id, status: "OUT_FOR_DELIVERY" },
    include: {
      restaurant: { select: { name: true, address: true, city: true, latitude: true, longitude: true } },
      lineItems: { select: { itemName: true, quantity: true } },
      user: { select: { name: true, phone: true } },
    },
  });
};

// Reject — just ignore, order stays available for others
const rejectOrder = async (orderId, userId) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    const err = new Error("Order not found.");
    err.statusCode = 404;
    throw err;
  }
  return { rejected: true, orderId };
};

// Get active delivery for this partner
const getActiveDelivery = async (userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!partner) return null;

  return prisma.order.findFirst({
    where: { deliveryPartnerId: partner.id, status: "OUT_FOR_DELIVERY" },
    include: {
      restaurant: { select: { name: true, address: true, city: true, latitude: true, longitude: true } },
      lineItems: { select: { itemName: true, quantity: true } },
      user: { select: { name: true, phone: true } },
    },
  });
};

// Mark delivered
const markDelivered = async (orderId, userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!partner) {
    const err = new Error("Profile not found.");
    err.statusCode = 404;
    throw err;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.deliveryPartnerId !== partner.id || order.status !== "OUT_FOR_DELIVERY") {
    const err = new Error("Cannot update this order.");
    err.statusCode = 400;
    throw err;
  }

  const [updatedOrder] = await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: { status: "DELIVERED" },
    }),
    prisma.deliveryPartner.update({
      where: { id: partner.id },
      data: { totalEarnings: { increment: DELIVERY_FEE_PAISE } },
    }),
  ]);

  return updatedOrder;
};

// Confirm COD payment and mark delivered
const confirmCodPaid = async (orderId, userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!partner) {
    const err = new Error("Profile not found.");
    err.statusCode = 404;
    throw err;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.deliveryPartnerId !== partner.id || order.status !== "OUT_FOR_DELIVERY") {
    const err = new Error("Cannot update this order.");
    err.statusCode = 400;
    throw err;
  }

  // Treat COD as orders without razorpayOrderId
  if (order.razorpayOrderId) {
    const err = new Error("Online payment already handled.");
    err.statusCode = 400;
    throw err;
  }

  const [updatedOrder] = await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: { status: "DELIVERED", paymentStatus: "PAID" },
    }),
    prisma.deliveryPartner.update({
      where: { id: partner.id },
      data: { totalEarnings: { increment: DELIVERY_FEE_PAISE } },
    }),
  ]);

  return updatedOrder;
};

// Earnings history
const getEarnings = async (userId) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!partner) {
    const err = new Error("Profile not found.");
    err.statusCode = 404;
    throw err;
  }

  const deliveries = await prisma.order.findMany({
    where: { deliveryPartnerId: partner.id, status: "DELIVERED" },
    include: {
      restaurant: { select: { name: true, city: true } },
      lineItems: { select: { itemName: true, quantity: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return {
    totalEarnings: partner.totalEarnings,
    totalDeliveries: deliveries.length,
    deliveries,
  };
};

export { registerDeliveryPartner, getOrCreateProfile, updateProfile, toggleOnline, getAvailableOrders, acceptOrder, rejectOrder, getActiveDelivery, markDelivered, confirmCodPaid, getEarnings };

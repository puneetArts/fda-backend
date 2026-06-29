import prisma from "../../config/prisma.js";

const getAnalytics = async () => {
  const [totalUsers, totalRestaurants, totalOrders, revenue, ordersByStatus, recentOrders] = await Promise.all([
    prisma.user.count(),
    prisma.restaurant.count({ where: { isApproved: true } }),
    prisma.order.count({ where: { paymentStatus: "PAID" } }),
    prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true, phone: true } },
        restaurant: { select: { name: true } },
      },
    }),
  ]);

  return {
    totalUsers,
    totalRestaurants,
    totalOrders,
    totalRevenuePaise: revenue._sum.totalAmount || 0,
    totalRevenueRupees: ((revenue._sum.totalAmount || 0) / 100).toFixed(2),
    ordersByStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count.id })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
      userName: o.user.name || o.user.phone,
      restaurantName: o.restaurant.name,
    })),
  };
};

const getRestaurantAnalytics = async (restaurantId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, name: true, city: true, isApproved: true, isActive: true },
  });

  if (!restaurant) {
    const err = new Error("Restaurant not found.");
    err.statusCode = 404;
    throw err;
  }

  const [totalOrders, revenue, ordersByStatus, recentOrders] = await Promise.all([
    prisma.order.count({ where: { restaurantId, paymentStatus: "PAID" } }),
    prisma.order.aggregate({
      where: { restaurantId, paymentStatus: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: { restaurantId },
      _count: { id: true },
    }),
    prisma.order.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true, phone: true } },
      },
    }),
  ]);

  return {
    restaurant,
    totalOrders,
    totalRevenuePaise: revenue._sum.totalAmount || 0,
    totalRevenueRupees: ((revenue._sum.totalAmount || 0) / 100).toFixed(2),
    ordersByStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count.id })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
      userName: o.user.name || o.user.phone,
    })),
  };
};

const listAllRestaurants = async ({ approved, page }) => {
  const limit = 20;
  const where = {};
  if (approved !== undefined) where.isApproved = approved === "true";

  const [restaurants, total] = await Promise.all([
    prisma.restaurant.findMany({
      where,
      include: { owner: { select: { name: true, phone: true, email: true } } },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.restaurant.count({ where }),
  ]);

  return { total, page, restaurants };
};

const approveRestaurant = async (id) => {
  return prisma.restaurant.update({ where: { id }, data: { isApproved: true } });
};

const suspendRestaurant = async (id) => {
  return prisma.restaurant.update({ where: { id }, data: { isActive: false, isApproved: false } });
};

const listAllUsers = async ({ role, page }) => {
  const limit = 20;
  const where = {};
  if (role) where.roles = { has: role };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, phone: true, email: true, roles: true, isActive: true, createdAt: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count({ where }),
  ]);

  return { total, page, users };
};

const toggleUserStatus = async (id) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    const err = new Error("User not found.");
    err.statusCode = 404;
    throw err;
  }
  return prisma.user.update({ where: { id }, data: { isActive: !user.isActive } });
};

const listDeliveryPartners = async () => {
  return prisma.deliveryPartner.findMany({
    include: { user: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "desc" },
  });
};

const getDeliveryPartnerAnalytics = async (deliveryPartnerId) => {
  const partner = await prisma.deliveryPartner.findUnique({
    where: { id: deliveryPartnerId },
    include: { user: { select: { name: true, phone: true } } },
  });

  if (!partner) {
    const err = new Error("Delivery partner not found.");
    err.statusCode = 404;
    throw err;
  }

  const [totalAssigned, totalDelivered, ordersByStatus, recentOrders] = await Promise.all([
    prisma.order.count({ where: { deliveryPartnerId } }),
    prisma.order.count({ where: { deliveryPartnerId, status: "DELIVERED" } }),
    prisma.order.groupBy({
      by: ["status"],
      where: { deliveryPartnerId },
      _count: { id: true },
    }),
    prisma.order.findMany({
      where: { deliveryPartnerId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true, phone: true } },
        restaurant: { select: { name: true } },
      },
    }),
  ]);

  return {
    partner: {
      id: partner.id,
      name: partner.user?.name || null,
      phone: partner.user?.phone,
      vehicleType: partner.vehicleType,
      vehicleNumber: partner.vehicleNumber,
      isApproved: partner.isApproved,
      isOnline: partner.isOnline,
      totalEarnings: partner.totalEarnings,
    },
    totalAssigned,
    totalDelivered,
    ordersByStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count.id })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
      userName: o.user.name || o.user.phone,
      restaurantName: o.restaurant.name,
    })),
  };
};

const approveDeliveryPartner = async (id) => {
  return prisma.deliveryPartner.update({ where: { id }, data: { isApproved: true } });
};

const suspendDeliveryPartner = async (id) => {
  return prisma.deliveryPartner.update({ where: { id }, data: { isApproved: false, isOnline: false } });
};

const approveDeliveryPartnerUpdate = async (id) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { id } });
  if (!partner) {
    const err = new Error("Delivery partner not found.");
    err.statusCode = 404;
    throw err;
  }

  return prisma.deliveryPartner.update({
    where: { id },
    data: {
      vehicleType: partner.pendingVehicleType ?? partner.vehicleType,
      vehicleNumber: partner.pendingVehicleNumber ?? partner.vehicleNumber,
      fuelType: partner.pendingFuelType ?? partner.fuelType,
      pendingVehicleType: null,
      pendingVehicleNumber: null,
      pendingFuelType: null,
      pendingUpdatedAt: null,
    },
  });
};

const rejectDeliveryPartnerUpdate = async (id) => {
  const partner = await prisma.deliveryPartner.findUnique({ where: { id } });
  if (!partner) {
    const err = new Error("Delivery partner not found.");
    err.statusCode = 404;
    throw err;
  }

  return prisma.deliveryPartner.update({
    where: { id },
    data: {
      pendingVehicleType: null,
      pendingVehicleNumber: null,
      pendingFuelType: null,
      pendingUpdatedAt: null,
    },
  });
};

export {
  getAnalytics,
  getRestaurantAnalytics,
  listAllRestaurants,
  approveRestaurant,
  suspendRestaurant,
  listAllUsers,
  toggleUserStatus,
  listDeliveryPartners,
  getDeliveryPartnerAnalytics,
  approveDeliveryPartner,
  suspendDeliveryPartner,
  approveDeliveryPartnerUpdate,
  rejectDeliveryPartnerUpdate,
};

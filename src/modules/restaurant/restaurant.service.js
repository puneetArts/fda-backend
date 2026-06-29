import prisma from "../../config/prisma.js";

const listRestaurants = async ({ city, cuisine, search }) => {
  const where = { isApproved: true, isActive: true };
  if (city) where.city = { contains: city, mode: "insensitive" };
  if (cuisine) where.cuisines = { has: cuisine };
  if (search) where.name = { contains: search, mode: "insensitive" };

  return prisma.restaurant.findMany({
    where,
    select: {
      id: true, name: true, description: true, city: true,
      cuisines: true, isVeg: true, isActive: true, openingTime: true,
      closingTime: true, latitude: true, longitude: true, imageUrl: true,
    },
  });
};

const findRestaurantById = async (restaurantId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: { foodItems: { where: { isAvailable: true } } },
  });
  if (!restaurant) {
    const err = new Error("Restaurant not found.");
    err.statusCode = 404;
    throw err;
  }
  return restaurant;
};

const findMyRestaurant = async (ownerId) => {
  const restaurant = await prisma.restaurant.findFirst({
    where: { ownerId },
    include: { foodItems: true },
  });
  if (!restaurant) {
    const err = new Error("No restaurant found for your account.");
    err.statusCode = 404;
    throw err;
  }
  return restaurant;
};

const findMyRestaurants = async (ownerId) => {
  return prisma.restaurant.findMany({
    where: { ownerId },
    orderBy: { createdAt: "asc" },
  });
};

const getRestaurantAnalytics = async (restaurantId, ownerId) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { id: restaurantId, ownerId } });
  if (!restaurant) {
    const err = new Error("Restaurant not found or unauthorized.");
    err.statusCode = 404;
    throw err;
  }

  const orders = await prisma.order.findMany({
    where: { restaurantId, paymentStatus: { in: ["PAID", "PENDING"] }, status: { not: "PAYMENT_PENDING" } },
    include: { lineItems: { select: { itemName: true, quantity: true } } },
    orderBy: { createdAt: "asc" },
  });

  const totalOrders = orders.length;
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "PAID")
    .reduce((s, o) => s + o.totalAmount, 0);

  // Orders by status
  const statusMap = {};
  for (const o of orders) {
    statusMap[o.status] = (statusMap[o.status] || 0) + 1;
  }
  const ordersByStatus = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

  // Daily revenue for last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const dailyMap = {};
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo);
    d.setDate(d.getDate() + i);
    dailyMap[d.toISOString().slice(0, 10)] = { orders: 0, revenue: 0 };
  }
  for (const o of orders) {
    const day = new Date(o.createdAt).toISOString().slice(0, 10);
    if (dailyMap[day]) {
      dailyMap[day].orders += 1;
      if (o.paymentStatus === "PAID") dailyMap[day].revenue += o.totalAmount;
    }
  }
  const dailyStats = Object.entries(dailyMap).map(([date, v]) => ({ date, ...v }));

  // Top items
  const itemMap = {};
  for (const o of orders) {
    for (const li of o.lineItems) {
      itemMap[li.itemName] = (itemMap[li.itemName] || 0) + li.quantity;
    }
  }
  const topItems = Object.entries(itemMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // Recent 10 orders
  const recentOrders = await prisma.order.findMany({
    where: { restaurantId },
    include: { user: { select: { name: true, phone: true } }, lineItems: { select: { itemName: true, quantity: true } } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return {
    restaurant,
    totalOrders,
    totalRevenueRupees: (totalRevenue / 100).toFixed(0),
    ordersByStatus,
    dailyStats,
    topItems,
    recentOrders,
  };
};

const createRestaurant = async (ownerId, data) => {
  return prisma.restaurant.create({ data: { ...data, ownerId } });
};

const updateRestaurant = async (restaurantId, ownerId, data) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { id: restaurantId, ownerId } });
  if (!restaurant) {
    const err = new Error("Restaurant not found or unauthorized.");
    err.statusCode = 404;
    throw err;
  }
  return prisma.restaurant.update({ where: { id: restaurantId }, data });
};

const toggleRestaurantStatus = async (restaurantId, ownerId) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { id: restaurantId, ownerId } });
  if (!restaurant) {
    const err = new Error("Restaurant not found or unauthorized.");
    err.statusCode = 404;
    throw err;
  }
  return prisma.restaurant.update({
    where: { id: restaurantId },
    data: { isActive: !restaurant.isActive },
  });
};

export { listRestaurants, findRestaurantById, findMyRestaurant, findMyRestaurants, getRestaurantAnalytics, createRestaurant, updateRestaurant, toggleRestaurantStatus };

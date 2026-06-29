import prisma from "../../config/prisma.js";

const getMenu = async (restaurantId) => {
  return prisma.foodItem.findMany({
    where: { restaurantId, isAvailable: true },
    orderBy: { category: "asc" },
  });
};

const addItem = async (ownerId, data) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { ownerId } });
  if (!restaurant) {
    const err = new Error("No restaurant found for your account.");
    err.statusCode = 404;
    throw err;
  }
  return prisma.foodItem.create({ data: { ...data, restaurantId: restaurant.id } });
};

const updateItem = async (itemId, ownerId, data) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { ownerId } });
  if (!restaurant) {
    const err = new Error("No restaurant found for your account.");
    err.statusCode = 404;
    throw err;
  }

  const item = await prisma.foodItem.findFirst({ where: { id: itemId, restaurantId: restaurant.id } });
  if (!item) {
    const err = new Error("Item not found or unauthorized.");
    err.statusCode = 404;
    throw err;
  }

  return prisma.foodItem.update({ where: { id: itemId }, data });
};

const deleteItem = async (itemId, ownerId) => {
  const restaurant = await prisma.restaurant.findFirst({ where: { ownerId } });
  if (!restaurant) {
    const err = new Error("No restaurant found for your account.");
    err.statusCode = 404;
    throw err;
  }

  const item = await prisma.foodItem.findFirst({ where: { id: itemId, restaurantId: restaurant.id } });
  if (!item) {
    const err = new Error("Item not found or unauthorized.");
    err.statusCode = 404;
    throw err;
  }

  await prisma.foodItem.update({ where: { id: itemId }, data: { isAvailable: false } });
};

export { getMenu, addItem, updateItem, deleteItem };

import prisma from "../../config/prisma.js";

const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const searchRestaurants = async ({ q, lat, lng, radius = 5, page = 1 }) => {
  const limit = 20;
  const offset = (parseInt(page) - 1) * limit;

  const restaurants = await prisma.restaurant.findMany({
    where: {
      isApproved: true,
      isActive: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { cuisines: { has: q } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    },
    select: {
      id: true, name: true, description: true, city: true,
      cuisines: true, latitude: true, longitude: true,
      openingTime: true, closingTime: true,
      foodItems: {
        where: { isAvailable: true, name: { contains: q, mode: "insensitive" } },
        select: { id: true, name: true, price: true, isVeg: true },
        take: 3,
      },
    },
    skip: offset,
    take: limit,
  });

  if (!lat || !lng) return restaurants;

  const userLat = parseFloat(lat);
  const userLng = parseFloat(lng);
  const radiusKm = parseFloat(radius);

  return restaurants.filter(
    (r) => haversineDistance(userLat, userLng, r.latitude, r.longitude) <= radiusKm
  );
};

export { searchRestaurants };

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const admin = await prisma.user.upsert({
    where: { phone: "+910000000000" },
    update: {},
    create: {
      phone: "+910000000000",
      name: "Super Admin",
      email: "admin@swiggy.com",
      roles: ["ADMIN"],
      isVerified: true,
      isActive: true,
    },
  });
  console.log("Admin created:", admin.phone);

  const partner = await prisma.user.upsert({
    where: { phone: "+911111111111" },
    update: {},
    create: {
      phone: "+911111111111",
      name: "Restaurant Owner",
      email: "owner@pizzahub.com",
      roles: ["CUSTOMER", "PARTNER"],
      isVerified: true,
      isActive: true,
    },
  });
  console.log("Partner created:", partner.phone);

  const customer = await prisma.user.upsert({
    where: { phone: "+912222222222" },
    update: {},
    create: {
      phone: "+912222222222",
      name: "Test Customer",
      roles: ["CUSTOMER"],
      isVerified: true,
      isActive: true,
    },
  });
  console.log("Customer created:", customer.phone);

  const restaurant = await prisma.restaurant.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      ownerId: partner.id,
      name: "Pizza Hub",
      description: "Best pizzas in town",
      address: "12 MG Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
      latitude: 12.9716,
      longitude: 77.5946,
      cuisines: ["Pizza", "Italian", "Pasta"],
      isActive: true,
      isApproved: true,
      openingTime: "10:00",
      closingTime: "23:00",
    },
  });
  console.log("Restaurant created:", restaurant.name);

  const items = [
    { name: "Margherita Pizza", description: "Classic tomato and cheese", price: 29900, category: "Pizza", isVeg: true },
    { name: "Pepperoni Pizza", description: "Loaded with pepperoni", price: 34900, category: "Pizza", isVeg: false },
    { name: "Pasta Arrabbiata", description: "Spicy tomato pasta", price: 19900, category: "Pasta", isVeg: true },
    { name: "Garlic Bread", description: "Crispy garlic bread", price: 9900, category: "Sides", isVeg: true },
  ];

  for (const item of items) {
    await prisma.foodItem.upsert({
      where: { id: `00000000-0000-0000-0000-00000000000${items.indexOf(item) + 2}` },
      update: {},
      create: {
        id: `00000000-0000-0000-0000-00000000000${items.indexOf(item) + 2}`,
        restaurantId: restaurant.id,
        ...item,
        isAvailable: true,
      },
    });
  }
  console.log("Food items created.");

  console.log("\nSeed complete. Test credentials:");
  console.log("Admin phone:    +910000000000");
  console.log("Partner phone:  +911111111111");
  console.log("Customer phone: +912222222222");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

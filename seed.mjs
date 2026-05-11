import pkg from "@prisma/client";
const PrismaClient = pkg.PrismaClient || pkg.default?.PrismaClient || pkg;
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "vegetables" },
      update: {},
      create: { name: "Vegetables", slug: "vegetables", description: "Fresh vegetables", icon: "🥬" },
    }),
    prisma.category.upsert({
      where: { slug: "fruits" },
      update: {},
      create: { name: "Fruits", slug: "fruits", description: "Fresh fruits", icon: "🍎" },
    }),
    prisma.category.upsert({
      where: { slug: "dairy" },
      update: {},
      create: { name: "Dairy", slug: "dairy", description: "Dairy products", icon: "🥛" },
    }),
    prisma.category.upsert({
      where: { slug: "grains-pulses" },
      update: {},
      create: { name: "Grains & Pulses", slug: "grains-pulses", description: "Grains and pulses", icon: "🌾" },
    }),
    prisma.category.upsert({
      where: { slug: "herbs-spices" },
      update: {},
      create: { name: "Herbs & Spices", slug: "herbs-spices", description: "Herbs and spices", icon: "🌿" },
    }),
    prisma.category.upsert({
      where: { slug: "honey-jams" },
      update: {},
      create: { name: "Honey & Jams", slug: "honey-jams", description: "Honey and jams", icon: "🍯" },
    }),
    prisma.category.upsert({
      where: { slug: "meat-poultry" },
      update: {},
      create: { name: "Meat & Poultry", slug: "meat-poultry", description: "Meat and poultry", icon: "🍗" },
    }),
    prisma.category.upsert({
      where: { slug: "eggs" },
      update: {},
      create: { name: "Eggs", slug: "eggs", description: "Fresh eggs", icon: "🥚" },
    }),
  ]);

  console.log(`Created ${categories.length} categories`);

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@bagimdan.com" },
    update: {},
    create: {
      email: "admin@bagimdan.com",
      hashedPassword: adminPassword,
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });

  console.log("Created admin user:", admin.email);

  // Create farmer user
  const farmerPassword = await bcrypt.hash("farmer123", 10);
  const farmer = await prisma.user.create({
    data: {
      email: "john@farm.com",
      hashedPassword: farmerPassword,
      role: "FARMER",
      emailVerified: new Date(),
      farm: {
        create: {
          name: "Green Valley Farm",
          description: "Organic farm in the valley",
          location: "Rural Area, Pakistan",
          latitude: 31.5204,
          longitude: 74.3587,
          isApproved: true,
        },
      },
    },
    include: { farm: true },
  });

  console.log("Created farmer user:", farmer.email);
  console.log("Created farm:", farmer.farm.name);

  // Create products
  const vegetablesCategory = categories.find((c) => c.slug === "vegetables");
  const fruitsCategory = categories.find((c) => c.slug === "fruits");

  const product1 = await prisma.product.create({
    data: {
      farmId: farmer.farm.id,
      categoryId: vegetablesCategory.id,
      name: "Fresh Tomatoes",
      description: "Organic fresh tomatoes",
      price: 150,
      unit: "kg",
      stock: 100,
      images: ["https://res.cloudinary.com/bagimdan/image/upload/v1/tomatoes.jpg"],
      isActive: true,
    },
  });

  const product2 = await prisma.product.create({
    data: {
      farmId: farmer.farm.id,
      categoryId: fruitsCategory.id,
      name: "Sweet Mangoes",
      description: "Delicious sweet mangoes",
      price: 300,
      unit: "kg",
      stock: 50,
      images: ["https://res.cloudinary.com/bagimdan/image/upload/v1/mangoes.jpg"],
      isActive: true,
    },
  });

  console.log("Created products:", [product1.name, product2.name]);

  // Create buyer user
  const buyerPassword = await bcrypt.hash("buyer123", 10);
  const buyer = await prisma.user.create({
    data: {
      email: "jane@buyer.com",
      hashedPassword: buyerPassword,
      role: "BUYER",
      emailVerified: new Date(),
    },
  });

  console.log("Created buyer user:", buyer.email);

  // Create sample order
  const order = await prisma.order.create({
    data: {
      buyerId: buyer.id,
      farmId: farmer.farm.id,
      status: "PENDING",
      subtotal: 450,
      shippingCost: 50,
      total: 500,
      shippingAddress: "123 Main St, City, Pakistan",
      orderItems: {
        create: [
          {
            productId: product1.id,
            quantity: 2,
            priceAtPurchase: 150,
          },
          {
            productId: product2.id,
            quantity: 1,
            priceAtPurchase: 300,
          },
        ],
      },
    },
    include: { orderItems: true },
  });

  console.log("Created sample order:", order.id);
  console.log("Database seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

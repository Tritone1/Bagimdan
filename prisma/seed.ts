import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Seeding database...");

  // Create categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "vegetables" },
      update: {},
      create: {
        name: "Vegetables",
        slug: "vegetables",
        description: "Fresh vegetables",
        icon: "🥬",
      },
    }),
    prisma.category.upsert({
      where: { slug: "fruits" },
      update: {},
      create: {
        name: "Fruits",
        slug: "fruits",
        description: "Fresh fruits",
        icon: "🍎",
      },
    }),
    prisma.category.upsert({
      where: { slug: "dairy" },
      update: {},
      create: {
        name: "Dairy",
        slug: "dairy",
        description: "Milk, cheese, yogurt",
        icon: "🥛",
      },
    }),
    prisma.category.upsert({
      where: { slug: "grains-pulses" },
      update: {},
      create: {
        name: "Grains & Pulses",
        slug: "grains-pulses",
        description: "Rice, dal, wheat",
        icon: "🌾",
      },
    }),
    prisma.category.upsert({
      where: { slug: "herbs-spices" },
      update: {},
      create: {
        name: "Herbs & Spices",
        slug: "herbs-spices",
        description: "Fresh herbs and spices",
        icon: "🌶️",
      },
    }),
    prisma.category.upsert({
      where: { slug: "honey-jams" },
      update: {},
      create: {
        name: "Honey & Jams",
        slug: "honey-jams",
        description: "Honey and preserves",
        icon: "🍯",
      },
    }),
    prisma.category.upsert({
      where: { slug: "meat-poultry" },
      update: {},
      create: {
        name: "Meat & Poultry",
        slug: "meat-poultry",
        description: "Meat and chicken",
        icon: "🍗",
      },
    }),
    prisma.category.upsert({
      where: { slug: "eggs" },
      update: {},
      create: {
        name: "Eggs",
        slug: "eggs",
        description: "Fresh eggs",
        icon: "🥚",
      },
    }),
  ]);

  console.log(`✅ Created ${categories.length} categories`);

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@bagimdan.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@bagimdan.com",
      hashedPassword: adminPassword,
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });

  console.log(`✅ Created admin user: ${admin.email}`);

  // Create sample farmer
  const farmerPassword = await bcrypt.hash("farmer123", 10);
  let farmer = await prisma.user.upsert({
    where: { email: "john@farm.com" },
    update: {},
    create: {
      name: "John Farmer",
      email: "john@farm.com",
      hashedPassword: farmerPassword,
      role: "FARMER",
      emailVerified: new Date(),
      farm: {
        create: {
          name: "Green Valley Farm",
          description: "Fresh organic vegetables from our farm",
          location: "Punjab, India",
          latitude: 31.5204,
          longitude: 74.3587,
          imageUrl:
            "https://images.unsplash.com/photo-1500382017468-f049863256f8?w=400",
          isApproved: true,
        },
      },
    },
    include: { farm: true },
  });

  // If farmer already existed but farm is not populated, fetch it
  if (!farmer.farm) {
    farmer = await prisma.user.findUnique({
      where: { email: "john@farm.com" },
      include: { farm: true },
    }) || farmer;
  }

  console.log(`✅ Created sample farmer: ${farmer.email}`);

  // Create sample products
  const vegetableCategory = categories.find((c) => c.slug === "vegetables")!;
  const fruitCategory = categories.find((c) => c.slug === "fruits")!;

  const products = await Promise.all([
    prisma.product.create({
      data: {
        farmId: farmer.farm!.id,
        categoryId: vegetableCategory.id,
        name: "Fresh Tomatoes",
        description: "Juicy red tomatoes, locally grown",
        price: 3.5,
        unit: "kg",
        stock: 50,
        images: ["https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400"],
        isActive: true,
      },
    }),
    prisma.product.create({
      data: {
        farmId: farmer.farm!.id,
        categoryId: fruitCategory.id,
        name: "Sweet Mangoes",
        description: "Ripe and sweet mangoes",
        price: 5.0,
        unit: "kg",
        stock: 30,
        images: ["https://images.unsplash.com/photo-1585518419759-50865aafb3d3?w=400"],
        isActive: true,
      },
    }),
  ]);

  console.log(`✅ Created ${products.length} sample products`);

  // Create sample buyer
  const buyerPassword = await bcrypt.hash("buyer123", 10);
  const buyer = await prisma.user.upsert({
    where: { email: "jane@buyer.com" },
    update: {},
    create: {
      name: "Jane Buyer",
      email: "jane@buyer.com",
      hashedPassword: buyerPassword,
      role: "BUYER",
      emailVerified: new Date(),
    },
  });

  console.log(`✅ Created sample buyer: ${buyer.email}`);

  // Delete existing sample orders for clean seeding
  await prisma.orderItem.deleteMany({
    where: {
      order: {
        buyerId: buyer.id,
        farmId: farmer.farm!.id,
      },
    },
  });

  await prisma.order.deleteMany({
    where: {
      buyerId: buyer.id,
      farmId: farmer.farm!.id,
    },
  });

  // Create sample order
  const order = await prisma.order.create({
    data: {
      buyerId: buyer.id,
      farmId: farmer.farm!.id,
      status: "PENDING",
      subtotal: 10.5,
      total: 10.5,
      shippingAddress: "123 Main St, City, State 12345",
      items: {
        create: [
          {
            productId: products[0].id,
            quantity: 2,
            priceAtPurchase: products[0].price,
          },
          {
            productId: products[1].id,
            quantity: 1,
            priceAtPurchase: products[1].price,
          },
        ],
      },
    },
  });

  console.log(`✅ Created sample order: ${order.id}`);

  console.log("\n🎉 Seeding complete!");
  console.log("\n📋 Test Credentials:");
  console.log("   Admin: admin@bagimdan.com / admin123");
  console.log("   Farmer: john@farm.com / farmer123");
  console.log("   Buyer: jane@buyer.com / buyer123");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

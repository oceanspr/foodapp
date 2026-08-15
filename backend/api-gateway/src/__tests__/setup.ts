import { PrismaClient, UserRole, OrderStatus } from '@prisma/client';
import bcryptjs from 'bcryptjs';

export const prisma = new PrismaClient();

export async function setupTestDatabase() {
  // Clean up existing data
  await prisma.order.deleteMany({});
  await prisma.menuItem.deleteMany({});
  await prisma.restaurant.deleteMany({});
  await prisma.user.deleteMany({});

  // Create test users
  const hashedPassword1 = bcryptjs.hashSync('password123', 10);
  const hashedPassword2 = bcryptjs.hashSync('admin123', 10);

  const user1 = await prisma.user.create({
    data: {
      email: 'customer@example.com',
      password: hashedPassword1,
      fullName: 'Jane Doe',
      role: UserRole.CUSTOMER,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      password: hashedPassword2,
      fullName: 'Admin User',
      role: UserRole.ADMIN,
    },
  });

  // Create test restaurants
  const restaurant1 = await prisma.restaurant.create({
    data: {
      name: 'Green Bowl',
      cuisine: 'Healthy',
      rating: 4.8,
      deliveryTime: 25,
      isOpen: true,
      menu: {
        create: [
          {
            name: 'Avocado Bowl',
            description: 'Rice, avocado, greens',
            price: 12.5,
            category: 'Bowls',
          },
          {
            name: 'Salmon Wrap',
            description: 'Fresh salmon wrap',
            price: 14.0,
            category: 'Wraps',
          },
        ],
      },
    },
  });

  const restaurant2 = await prisma.restaurant.create({
    data: {
      name: 'Fire Pizza',
      cuisine: 'Italian',
      rating: 4.6,
      deliveryTime: 30,
      isOpen: true,
      menu: {
        create: [
          {
            name: 'Margherita Pizza',
            description: 'Classic pizza',
            price: 18.0,
            category: 'Pizza',
          },
          {
            name: 'Pesto Pasta',
            description: 'Fresh basil pesto pasta',
            price: 16.5,
            category: 'Pasta',
          },
        ],
      },
    },
  });

  return {
    user1,
    user2,
    restaurant1,
    restaurant2,
  };
}

export async function cleanupTestDatabase() {
  await prisma.order.deleteMany({});
  await prisma.menuItem.deleteMany({});
  await prisma.restaurant.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.$disconnect();
}

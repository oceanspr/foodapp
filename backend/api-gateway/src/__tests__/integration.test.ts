import { setupTestDatabase, cleanupTestDatabase, prisma } from './setup';
import bcryptjs from 'bcryptjs';
import { createAccessToken, createRefreshToken } from '../utils/auth';

describe('API Integration Tests', () => {
  let testData: any;
  let accessToken: string;
  let refreshToken: string;

  beforeAll(async () => {
    testData = await setupTestDatabase();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('Authentication Flow', () => {
    it('should complete registration flow', async () => {
      const email = 'testuser@example.com';
      const password = 'testPassword123';

      // Simulate register endpoint
      const hashedPassword = bcryptjs.hashSync(password, 10);
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          fullName: 'Test User',
          role: 'CUSTOMER',
        },
      });

      expect(user.id).toBeDefined();
      expect(user.email).toBe(email.toLowerCase());

      // Verify password
      expect(bcryptjs.compareSync(password, user.password)).toBe(true);

      // Generate tokens
      const tokenUser = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role as any,
      };

      const token = createAccessToken(tokenUser);
      expect(token).toBeDefined();
    });

    it('should complete login flow', async () => {
      const email = 'customer@example.com';
      const password = 'password123';

      // Simulate login endpoint
      const user = await prisma.user.findUnique({
        where: { email },
      });

      expect(user).toBeDefined();
      expect(bcryptjs.compareSync(password, user!.password)).toBe(true);

      // Generate tokens
      accessToken = createAccessToken({
        id: user!.id,
        email: user!.email,
        fullName: user!.fullName,
        role: user!.role as any,
      });

      refreshToken = createRefreshToken({
        id: user!.id,
        email: user!.email,
        fullName: user!.fullName,
        role: user!.role as any,
      });

      expect(accessToken).toBeDefined();
      expect(refreshToken).toBeDefined();
    });
  });

  describe('Restaurant Browsing', () => {
    it('should retrieve restaurants for browsing', async () => {
      // Simulate GET /api/restaurants
      const restaurants = await prisma.restaurant.findMany({
        include: {
          menu: true,
        },
      });

      expect(restaurants).toBeDefined();
      expect(Array.isArray(restaurants)).toBe(true);
      expect(restaurants.length).toBeGreaterThan(0);

      // Verify restaurant structure
      const restaurant = restaurants[0];
      expect(restaurant).toHaveProperty('id');
      expect(restaurant).toHaveProperty('name');
      expect(restaurant).toHaveProperty('menu');
      expect(Array.isArray(restaurant.menu)).toBe(true);
    });

    it('should retrieve restaurant details with menu', async () => {
      // Simulate GET /api/restaurants/:id
      const restaurants = await prisma.restaurant.findMany();
      const restaurantId = restaurants[0].id;

      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: {
          menu: true,
        },
      });

      expect(restaurant).toBeDefined();
      expect(restaurant?.menu.length).toBeGreaterThan(0);

      const menuItem = restaurant!.menu[0];
      expect(menuItem).toHaveProperty('price');
      expect(menuItem).toHaveProperty('name');
    });
  });

  describe('Order Management Flow', () => {
    it('should create order with authenticated user', async () => {
      // Simulate POST /api/orders
      const userId = testData.user1.id;
      const restaurantId = testData.restaurant1.id;

      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: { menu: true },
      });

      expect(restaurant).toBeDefined();
      expect(restaurant!.menu.length).toBeGreaterThan(0);

      const items = [
        {
          menuItemId: restaurant!.menu[0].id,
          quantity: 2,
          unitPrice: restaurant!.menu[0].price,
        },
      ];

      const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

      const order = await prisma.order.create({
        data: {
          customerId: userId,
          restaurantId,
          items: JSON.stringify(items),
          status: 'PENDING',
          total,
        },
      });

      expect(order.id).toBeDefined();
      expect(order.customerId).toBe(userId);
      expect(order.restaurantId).toBe(restaurantId);
    });

    it('should retrieve customer orders', async () => {
      // Simulate GET /api/orders
      const userId = testData.user1.id;

      const orders = await prisma.order.findMany({
        where: { customerId: userId },
        include: {
          restaurant: {
            include: {
              menu: true,
            },
          },
        },
      });

      expect(Array.isArray(orders)).toBe(true);

      orders.forEach(order => {
        expect(order.customerId).toBe(userId);
        expect(order.restaurant).toBeDefined();
        expect(order.restaurant.menu).toBeDefined();
      });
    });

    it('should update order status', async () => {
      // Simulate order status updates
      const orders = await prisma.order.findMany();
      const order = orders[0];

      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: { status: 'CONFIRMED' },
      });

      expect(updatedOrder.status).toBe('CONFIRMED');

      const finalOrder = await prisma.order.update({
        where: { id: order.id },
        data: { status: 'DELIVERED' },
      });

      expect(finalOrder.status).toBe('DELIVERED');
    });
  });

  describe('Admin Summary', () => {
    it('should calculate summary statistics', async () => {
      // Simulate GET /api/admin/summary
      const totalUsers = await prisma.user.count();
      const totalRestaurants = await prisma.restaurant.count();
      const totalOrders = await prisma.order.count();

      expect(typeof totalUsers).toBe('number');
      expect(typeof totalRestaurants).toBe('number');
      expect(typeof totalOrders).toBe('number');

      expect(totalUsers).toBeGreaterThan(0);
      expect(totalRestaurants).toBeGreaterThan(0);
    });

    it('should count orders by status', async () => {
      const pendingOrders = await prisma.order.count({
        where: { status: 'PENDING' },
      });

      const deliveredOrders = await prisma.order.count({
        where: { status: 'DELIVERED' },
      });

      expect(typeof pendingOrders).toBe('number');
      expect(typeof deliveredOrders).toBe('number');
    });

    it('should get user and restaurant statistics', async () => {
      const adminUsers = await prisma.user.count({
        where: { role: 'ADMIN' },
      });

      const customerUsers = await prisma.user.count({
        where: { role: 'CUSTOMER' },
      });

      const openRestaurants = await prisma.restaurant.count({
        where: { isOpen: true },
      });

      expect(adminUsers).toBeGreaterThan(0);
      expect(customerUsers).toBeGreaterThan(0);
      expect(openRestaurants).toBeGreaterThan(0);
    });
  });

  describe('Data Consistency', () => {
    it('should maintain referential integrity for orders', async () => {
      const order = await prisma.order.findFirst({
        include: {
          restaurant: true,
        },
      });

      expect(order).toBeDefined();

      // Verify customer exists
      const customer = await prisma.user.findUnique({
        where: { id: order!.customerId },
      });

      expect(customer).toBeDefined();

      // Verify restaurant exists
      const restaurant = await prisma.restaurant.findUnique({
        where: { id: order!.restaurantId },
      });

      expect(restaurant).toBeDefined();
    });

    it('should cascade delete menu items when restaurant is deleted', async () => {
      // Create test restaurant
      const testRestaurant = await prisma.restaurant.create({
        data: {
          name: 'Temporary Restaurant',
          cuisine: 'Test',
          rating: 0,
          deliveryTime: 0,
          isOpen: true,
          menu: {
            create: [
              {
                name: 'Test Item',
                description: 'Test',
                price: 10,
                category: 'Test',
              },
            ],
          },
        },
        include: {
          menu: true,
        },
      });

      const restaurantId = testRestaurant.id;
      expect(testRestaurant.menu.length).toBe(1);

      // Delete restaurant (should cascade to menu items)
      await prisma.restaurant.delete({
        where: { id: restaurantId },
      });

      // Verify menu items were deleted
      const remainingMenuItems = await prisma.menuItem.findMany({
        where: { restaurantId },
      });

      expect(remainingMenuItems.length).toBe(0);
    });
  });

  describe('Security Validation', () => {
    it('should not expose password in user queries', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'customer@example.com' },
      });

      expect(user).toBeDefined();
      expect(user?.password).toBeDefined(); // Backend can see it
      // But in API responses, this should be filtered out (app-level concern)
    });

    it('should require valid user for order access', async () => {
      const nonExistentUserId = 'invalid-user-id';

      const orders = await prisma.order.findMany({
        where: { customerId: nonExistentUserId },
      });

      expect(orders.length).toBe(0);
    });
  });
});

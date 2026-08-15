import { setupTestDatabase, cleanupTestDatabase, prisma } from './setup';
import { OrderStatus } from '@prisma/client';

describe('Orders - Database Integration', () => {
  let testData: any;

  beforeAll(async () => {
    testData = await setupTestDatabase();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('Order Creation', () => {
    it('should create a new order with correct data', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([{ menuItemId: 'item_1', quantity: 2, unitPrice: 12.5 }]),
          status: OrderStatus.PENDING,
          total: 25.0,
        },
        include: {
          restaurant: {
            include: {
              menu: true,
            },
          },
        },
      });

      expect(order.customerId).toBe(testData.user1.id);
      expect(order.restaurantId).toBe(testData.restaurant1.id);
      expect(order.status).toBe(OrderStatus.PENDING);
      expect(order.total).toBe(25.0);
    });

    it('should store order items as JSON', async () => {
      const items = [
        { menuItemId: 'menu_1', quantity: 2, unitPrice: 12.5 },
        { menuItemId: 'menu_2', quantity: 1, unitPrice: 14.0 },
      ];

      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify(items),
          status: OrderStatus.PENDING,
          total: 39.0,
        },
      });

      const parsedItems = JSON.parse(order.items);
      expect(parsedItems).toEqual(items);
      expect(parsedItems.length).toBe(2);
    });

    it('should have correct order timestamps', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([]),
          status: OrderStatus.PENDING,
          total: 0,
        },
      });

      expect(order.createdAt).toBeDefined();
      expect(order.updatedAt).toBeDefined();
      expect(order.createdAt instanceof Date).toBe(true);
    });
  });

  describe('Order Retrieval by Customer', () => {
    beforeEach(async () => {
      // Create test orders
      await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([{ menuItemId: 'item_1', quantity: 1 }]),
          status: OrderStatus.PENDING,
          total: 12.5,
        },
      });

      await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant2.id,
          items: JSON.stringify([{ menuItemId: 'item_2', quantity: 2 }]),
          status: OrderStatus.CONFIRMED,
          total: 36.0,
        },
      });
    });

    it('should retrieve all orders for a specific customer', async () => {
      const orders = await prisma.order.findMany({
        where: { customerId: testData.user1.id },
      });

      expect(orders.length).toBeGreaterThan(0);
      orders.forEach(order => {
        expect(order.customerId).toBe(testData.user1.id);
      });
    });

    it('should include restaurant data with orders', async () => {
      const orders = await prisma.order.findMany({
        where: { customerId: testData.user1.id },
        include: {
          restaurant: {
            include: {
              menu: true,
            },
          },
        },
      });

      expect(orders.length).toBeGreaterThan(0);
      orders.forEach(order => {
        expect(order.restaurant).toBeDefined();
        expect(order.restaurant.name).toBeDefined();
        expect(order.restaurant.menu).toBeDefined();
      });
    });

    it('should not retrieve orders for other customers', async () => {
      const orders = await prisma.order.findMany({
        where: { customerId: testData.user2.id },
      });

      orders.forEach(order => {
        expect(order.customerId).toBe(testData.user2.id);
      });
    });
  });

  describe('Order Status', () => {
    it('should create order with PENDING status', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([]),
          status: OrderStatus.PENDING,
          total: 0,
        },
      });

      expect(order.status).toBe(OrderStatus.PENDING);
    });

    it('should update order status', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([]),
          status: OrderStatus.PENDING,
          total: 0,
        },
      });

      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CONFIRMED },
      });

      expect(updatedOrder.status).toBe(OrderStatus.CONFIRMED);
    });

    it('should handle all order status values', async () => {
      const statuses = [
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        OrderStatus.PREPARING,
        OrderStatus.READY,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
      ];

      for (const status of statuses) {
        const order = await prisma.order.create({
          data: {
            customerId: testData.user1.id,
            restaurantId: testData.restaurant1.id,
            items: JSON.stringify([]),
            status,
            total: 0,
          },
        });

        expect(order.status).toBe(status);
      }
    });
  });

  describe('Order Calculations', () => {
    it('should calculate order total correctly', async () => {
      const items = [
        { menuItemId: 'item_1', quantity: 2, unitPrice: 10.0 },
        { menuItemId: 'item_2', quantity: 3, unitPrice: 5.0 },
      ];

      const expectedTotal = 2 * 10.0 + 3 * 5.0; // 35.0

      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify(items),
          status: OrderStatus.PENDING,
          total: expectedTotal,
        },
      });

      expect(order.total).toBe(35.0);
    });

    it('should handle decimal prices', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([]),
          status: OrderStatus.PENDING,
          total: 19.99,
        },
      });

      expect(order.total).toBe(19.99);
    });
  });

  describe('Order Queries', () => {
    it('should count total orders', async () => {
      const count = await prisma.order.count();
      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('should count orders by status', async () => {
      const pendingCount = await prisma.order.count({
        where: { status: OrderStatus.PENDING },
      });

      expect(typeof pendingCount).toBe('number');
    });

    it('should count orders by customer', async () => {
      const customerOrderCount = await prisma.order.count({
        where: { customerId: testData.user1.id },
      });

      expect(customerOrderCount).toBeGreaterThan(0);
    });

    it('should count orders by restaurant', async () => {
      const restaurantOrderCount = await prisma.order.count({
        where: { restaurantId: testData.restaurant1.id },
      });

      expect(typeof restaurantOrderCount).toBe('number');
    });
  });

  describe('Order Integrity', () => {
    it('should enforce customer FK constraint', async () => {
      await expect(
        prisma.order.create({
          data: {
            customerId: 'non-existent-user',
            restaurantId: testData.restaurant1.id,
            items: JSON.stringify([]),
            status: OrderStatus.PENDING,
            total: 0,
          },
        })
      ).rejects.toThrow();
    });

    it('should enforce restaurant FK constraint', async () => {
      await expect(
        prisma.order.create({
          data: {
            customerId: testData.user1.id,
            restaurantId: 'non-existent-restaurant',
            items: JSON.stringify([]),
            status: OrderStatus.PENDING,
            total: 0,
          },
        })
      ).rejects.toThrow();
    });

    it('should have order properties', async () => {
      const order = await prisma.order.create({
        data: {
          customerId: testData.user1.id,
          restaurantId: testData.restaurant1.id,
          items: JSON.stringify([]),
          status: OrderStatus.PENDING,
          total: 0,
        },
      });

      expect(order).toHaveProperty('id');
      expect(order).toHaveProperty('customerId');
      expect(order).toHaveProperty('restaurantId');
      expect(order).toHaveProperty('items');
      expect(order).toHaveProperty('status');
      expect(order).toHaveProperty('total');
      expect(order).toHaveProperty('createdAt');
      expect(order).toHaveProperty('updatedAt');
    });
  });
});

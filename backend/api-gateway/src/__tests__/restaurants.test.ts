import { setupTestDatabase, cleanupTestDatabase, prisma } from './setup';

describe('Restaurants - Database Integration', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('Restaurant Listing', () => {
    it('should retrieve all restaurants with menu items', async () => {
      const restaurants = await prisma.restaurant.findMany({
        include: {
          menu: true,
        },
      });

      expect(restaurants.length).toBeGreaterThan(0);
      expect(restaurants[0].name).toBeDefined();
      expect(restaurants[0].menu).toBeDefined();
      expect(Array.isArray(restaurants[0].menu)).toBe(true);
    });

    it('should have correct restaurant data structure', async () => {
      const restaurants = await prisma.restaurant.findMany({
        include: {
          menu: true,
        },
      });

      const restaurant = restaurants[0];
      expect(restaurant).toHaveProperty('id');
      expect(restaurant).toHaveProperty('name');
      expect(restaurant).toHaveProperty('cuisine');
      expect(restaurant).toHaveProperty('rating');
      expect(restaurant).toHaveProperty('deliveryTime');
      expect(restaurant).toHaveProperty('isOpen');
      expect(restaurant).toHaveProperty('createdAt');
      expect(restaurant).toHaveProperty('updatedAt');
    });

    it('should retrieve menu items for a restaurant', async () => {
      const restaurant = await prisma.restaurant.findFirst({
        include: {
          menu: true,
        },
      });

      expect(restaurant).toBeDefined();
      expect(restaurant?.menu.length).toBeGreaterThan(0);

      const menuItem = restaurant!.menu[0];
      expect(menuItem).toHaveProperty('id');
      expect(menuItem).toHaveProperty('name');
      expect(menuItem).toHaveProperty('description');
      expect(menuItem).toHaveProperty('price');
      expect(menuItem).toHaveProperty('category');
      expect(menuItem).toHaveProperty('restaurantId');
    });
  });

  describe('Restaurant Details', () => {
    it('should retrieve a single restaurant by ID', async () => {
      const allRestaurants = await prisma.restaurant.findMany();
      const restaurantId = allRestaurants[0].id;

      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: {
          menu: true,
        },
      });

      expect(restaurant).toBeDefined();
      expect(restaurant?.id).toBe(restaurantId);
      expect(restaurant?.menu).toBeDefined();
    });

    it('should return null for non-existent restaurant', async () => {
      const restaurant = await prisma.restaurant.findUnique({
        where: { id: 'non-existent-id' },
        include: {
          menu: true,
        },
      });

      expect(restaurant).toBeNull();
    });

    it('should have correct restaurant attributes', async () => {
      const restaurant = await prisma.restaurant.findFirst({
        include: {
          menu: true,
        },
      });

      expect(restaurant?.name).toBeDefined();
      expect(restaurant?.cuisine).toBeDefined();
      expect(typeof restaurant?.rating).toBe('number');
      expect(typeof restaurant?.deliveryTime).toBe('number');
      expect(typeof restaurant?.isOpen).toBe('boolean');
    });
  });

  describe('Menu Items', () => {
    it('should retrieve all menu items for a restaurant', async () => {
      const restaurant = await prisma.restaurant.findFirst({
        include: {
          menu: true,
        },
      });

      expect(restaurant?.menu).toBeDefined();
      expect(restaurant?.menu.length).toBeGreaterThan(0);

      restaurant?.menu.forEach(item => {
        expect(item.name).toBeDefined();
        expect(item.price).toBeGreaterThan(0);
        expect(item.category).toBeDefined();
      });
    });

    it('should have correct menu item structure', async () => {
      const menuItem = await prisma.menuItem.findFirst();

      expect(menuItem).toHaveProperty('id');
      expect(menuItem).toHaveProperty('name');
      expect(menuItem).toHaveProperty('description');
      expect(menuItem).toHaveProperty('price');
      expect(menuItem).toHaveProperty('category');
      expect(menuItem).toHaveProperty('restaurantId');
      expect(menuItem).toHaveProperty('createdAt');
      expect(menuItem).toHaveProperty('updatedAt');
    });

    it('should find menu items by restaurant', async () => {
      const restaurant = await prisma.restaurant.findFirst();
      const menuItems = await prisma.menuItem.findMany({
        where: { restaurantId: restaurant?.id },
      });

      expect(menuItems.length).toBeGreaterThan(0);
      menuItems.forEach(item => {
        expect(item.restaurantId).toBe(restaurant?.id);
      });
    });

    it('should have correct pricing for menu items', async () => {
      const menuItems = await prisma.menuItem.findMany();

      menuItems.forEach(item => {
        expect(typeof item.price).toBe('number');
        expect(item.price).toBeGreaterThan(0);
      });
    });
  });

  describe('Restaurant Filtering', () => {
    it('should filter restaurants by open status', async () => {
      const openRestaurants = await prisma.restaurant.findMany({
        where: { isOpen: true },
      });

      expect(openRestaurants.length).toBeGreaterThan(0);
      openRestaurants.forEach(r => {
        expect(r.isOpen).toBe(true);
      });
    });

    it('should retrieve restaurant count', async () => {
      const count = await prisma.restaurant.count();

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThan(0);
    });
  });

  describe('Menu Item Search', () => {
    it('should find menu item by name', async () => {
      const menuItem = await prisma.menuItem.findFirst({
        where: {
          name: {
            contains: 'Pizza',
            mode: 'insensitive',
          },
        },
      });

      expect(menuItem).toBeDefined();
      expect(menuItem?.name.toLowerCase()).toContain('pizza');
    });

    it('should find menu items by category', async () => {
      const items = await prisma.menuItem.findMany({
        where: {
          category: 'Pizza',
        },
      });

      expect(items.length).toBeGreaterThan(0);
      items.forEach(item => {
        expect(item.category).toBe('Pizza');
      });
    });
  });
});

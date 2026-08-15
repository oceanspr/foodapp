import { setupTestDatabase, cleanupTestDatabase, prisma } from './setup';
import bcryptjs from 'bcryptjs';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from '../utils/auth';

describe('Authentication - Database Integration', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('User Registration', () => {
    it('should create a new user with hashed password', async () => {
      const email = 'newuser@example.com';
      const password = 'securePassword123';
      const hashedPassword = bcryptjs.hashSync(password, 10);

      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName: 'New User',
          role: 'CUSTOMER',
        },
      });

      expect(user.email).toBe(email);
      expect(user.fullName).toBe('New User');
      expect(user.role).toBe('CUSTOMER');
      expect(user.password).not.toBe(password); // Should be hashed
      expect(bcryptjs.compareSync(password, user.password)).toBe(true);
    });

    it('should prevent duplicate email registration', async () => {
      await expect(
        prisma.user.create({
          data: {
            email: 'customer@example.com',
            password: 'anypassword',
            fullName: 'Duplicate User',
            role: 'CUSTOMER',
          },
        })
      ).rejects.toThrow();
    });

    it('should assign correct role on registration', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'restaurant@example.com',
          password: bcryptjs.hashSync('password', 10),
          fullName: 'Restaurant Owner',
          role: 'RESTAURANT',
        },
      });

      expect(user.role).toBe('RESTAURANT');
    });
  });

  describe('User Login', () => {
    it('should find user by email', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'customer@example.com' },
      });

      expect(user).toBeDefined();
      expect(user?.email).toBe('customer@example.com');
      expect(user?.fullName).toBe('Jane Doe');
    });

    it('should verify password correctly', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'customer@example.com' },
      });

      expect(user).toBeDefined();
      const passwordMatches = bcryptjs.compareSync('password123', user!.password);
      expect(passwordMatches).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'customer@example.com' },
      });

      expect(user).toBeDefined();
      const passwordMatches = bcryptjs.compareSync('wrongpassword', user!.password);
      expect(passwordMatches).toBe(false);
    });

    it('should return null for non-existent user', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'nonexistent@example.com' },
      });

      expect(user).toBeNull();
    });
  });

  describe('Token Refresh', () => {
    it('should verify user exists for token refresh', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'customer@example.com' },
      });

      expect(user).toBeDefined();
      expect(user?.id).toBeDefined();

      // Create and verify refresh token
      const refreshToken = createRefreshToken({
        id: user!.id,
        email: user!.email,
        fullName: user!.fullName,
        role: user!.role as any,
      });

      const payload = verifyRefreshToken(refreshToken);
      expect(payload.id).toBe(user!.id);

      // Verify user still exists
      const refreshedUser = await prisma.user.findUnique({
        where: { id: payload.id },
      });

      expect(refreshedUser).toBeDefined();
    });

    it('should return user data for token payload', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'admin@example.com' },
      });

      expect(user).toBeDefined();

      const tokenUser = {
        id: user!.id,
        email: user!.email,
        fullName: user!.fullName,
        role: user!.role,
      };

      const accessToken = createAccessToken(tokenUser);
      expect(accessToken).toBeDefined();
      expect(typeof accessToken).toBe('string');
    });
  });

  describe('User Queries by Role', () => {
    it('should find admin users', async () => {
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' },
      });

      expect(admins.length).toBeGreaterThan(0);
      expect(admins[0].role).toBe('ADMIN');
    });

    it('should find customer users', async () => {
      const customers = await prisma.user.findMany({
        where: { role: 'CUSTOMER' },
      });

      expect(customers.length).toBeGreaterThan(0);
      expect(customers[0].role).toBe('CUSTOMER');
    });
  });
});

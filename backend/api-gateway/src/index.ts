import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import bcryptjs from 'bcryptjs';
import { config } from './config';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from './utils/auth';
import { AuthenticatedRequest, requireAuth, requireRole } from './middleware/auth';
import { db } from './db';

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/docs', (_req, res) => {
  res.json({
    title: 'FoodApp API',
    version: '1.0.0',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        refresh: 'POST /api/auth/refresh',
      },
      restaurants: {
        list: 'GET /api/restaurants',
        details: 'GET /api/restaurants/:id',
      },
      orders: {
        list: 'GET /api/orders',
        create: 'POST /api/orders',
      },
    },
  });
});

app.post('/api/auth/register', async (req, res) => {
  const { fullName, email, password, role = 'CUSTOMER' } = req.body || {};

  if (!fullName || !email || !password) {
    return res
      .status(400)
      .json({ success: false, message: 'fullName, email, and password are required' });
  }

  const exists = await db.user.findUnique({
    where: { email: String(email).toLowerCase() },
  });

  if (exists) {
    return res.status(409).json({ success: false, message: 'User already exists' });
  }

  const hashedPassword = bcryptjs.hashSync(String(password), 10);

  const user = await db.user.create({
    data: {
      email: String(email).toLowerCase(),
      password: hashedPassword,
      fullName: String(fullName),
      role: (role.toUpperCase() as any) || 'CUSTOMER',
    },
  });

  const tokenUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };

  const accessToken = createAccessToken(tokenUser);
  const refreshToken = createRefreshToken(tokenUser);

  return res.status(201).json({
    success: true,
    data: { user: tokenUser, accessToken, refreshToken },
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const user = await db.user.findUnique({
    where: { email: String(email).toLowerCase() },
  });

  if (!user || !bcryptjs.compareSync(String(password), user.password)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const tokenUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };

  return res.json({
    success: true,
    data: {
      user: tokenUser,
      accessToken: createAccessToken(tokenUser),
      refreshToken: createRefreshToken(tokenUser),
    },
  });
});

app.post('/api/auth/refresh', async (req, res) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    return res.status(400).json({ success: false, message: 'refreshToken is required' });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const user = await db.user.findUnique({
      where: { id: payload.id },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const tokenUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    return res.json({
      success: true,
      data: {
        user: tokenUser,
        accessToken: createAccessToken(tokenUser),
        refreshToken: createRefreshToken(tokenUser),
      },
    });
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
});

app.get('/api/restaurants', async (_req, res) => {
  const restaurants = await db.restaurant.findMany({
    include: {
      menu: true,
    },
  });

  return res.json({ success: true, data: restaurants });
});

app.get('/api/restaurants/:id', async (req, res) => {
  const restaurant = await db.restaurant.findUnique({
    where: { id: req.params.id },
    include: {
      menu: true,
    },
  });

  if (!restaurant) {
    return res.status(404).json({ success: false, message: 'Restaurant not found' });
  }

  return res.json({ success: true, data: restaurant });
});

app.get('/api/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const orders = await db.order.findMany({
    where: { customerId: userId },
    include: {
      restaurant: {
        include: {
          menu: true,
        },
      },
    },
  });

  return res.json({ success: true, data: orders });
});

app.post('/api/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { restaurantId, items } = req.body || {};
  const customerId = req.user?.id;

  if (!customerId) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  if (!restaurantId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'restaurantId and items are required' });
  }

  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      menu: true,
    },
  });

  if (!restaurant) {
    return res.status(404).json({ success: false, message: 'Restaurant not found' });
  }

  const calculatedTotal = items.reduce((sum: number, item: any) => {
    const menuItem = restaurant.menu.find(menuEntry => menuEntry.id === item.menuItemId);
    return sum + (menuItem ? menuItem.price * item.quantity : 0);
  }, 0);

  const order = await db.order.create({
    data: {
      customerId,
      restaurantId,
      items: JSON.stringify(items),
      status: 'PENDING',
      total: Number(calculatedTotal.toFixed(2)),
    },
    include: {
      restaurant: {
        include: {
          menu: true,
        },
      },
    },
  });

  return res.status(201).json({ success: true, data: order });
});

app.get(
  '/api/admin/summary',
  requireAuth,
  requireRole(['ADMIN']),
  async (_req: AuthenticatedRequest, res) => {
    const totalUsers = await db.user.count();
    const totalRestaurants = await db.restaurant.count();
    const totalOrders = await db.order.count();

    return res.json({
      success: true,
      data: {
        totalUsers,
        totalRestaurants,
        totalOrders,
        readyForLaunch: true,
      },
    });
  }
);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
});

app.listen(config.port, () => {
  console.log(`🚀 API Gateway running on http://localhost:${config.port}`);
});

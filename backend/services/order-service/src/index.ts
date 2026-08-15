import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.ORDER_SERVICE_PORT || 3003);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'order-service', timestamp: new Date().toISOString() });
});

app.get('/api/orders', (_req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'ord_1',
        customerId: 'user_1',
        restaurantId: 'rest_1',
        items: [{ menuItemId: 'item_1', quantity: 2, unitPrice: 12.5 }],
        status: 'pending',
        total: 25,
        createdAt: new Date().toISOString(),
      },
    ],
  });
});

app.listen(port, () => {
  console.log(`Order service running on http://localhost:${port}`);
});

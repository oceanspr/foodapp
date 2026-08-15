import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.RESTAURANT_SERVICE_PORT || 3002);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'restaurant-service', timestamp: new Date().toISOString() });
});

app.get('/api/restaurants', (_req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'rest_1',
        name: 'Green Bowl',
        cuisine: 'Healthy',
        rating: 4.8,
        deliveryTime: 25,
        isOpen: true,
      },
      {
        id: 'rest_2',
        name: 'Fire Pizza',
        cuisine: 'Italian',
        rating: 4.6,
        deliveryTime: 30,
        isOpen: true,
      },
    ],
  });
});

app.listen(port, () => {
  console.log(`Restaurant service running on http://localhost:${port}`);
});

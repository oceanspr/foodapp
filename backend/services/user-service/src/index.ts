import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.USER_SERVICE_PORT || 3001);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user-service', timestamp: new Date().toISOString() });
});

app.get('/api/users', (_req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'user_1',
        email: 'customer@example.com',
        fullName: 'Jane Doe',
        role: 'customer',
        createdAt: new Date().toISOString(),
      },
    ],
  });
});

app.listen(port, () => {
  console.log(`User service running on http://localhost:${port}`);
});

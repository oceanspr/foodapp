import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.PAYMENT_SERVICE_PORT || 3004);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'payment-service', timestamp: new Date().toISOString() });
});

app.post('/api/payments/checkout', (_req, res) => {
  res.json({
    success: true,
    data: {
      paymentId: 'pay_123',
      status: 'approved',
      amount: 25.0,
      currency: 'USD',
    },
  });
});

app.listen(port, () => {
  console.log(`Payment service running on http://localhost:${port}`);
});

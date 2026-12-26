import express from 'express';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middlewares/errorMiddleware.js';
const app = express();
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use('/api', routes);
app.get('/health', (req, res) => res.status(200).json({ status: 'success', message: 'MamaMed API is running' }));
app.use(notFoundHandler);
app.use(errorHandler);
export default app;
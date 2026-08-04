import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

// Routes
import authRoutes from './routes/authRoutes';
import cropRoutes from './routes/cropRoutes';
import livestockRoutes from './routes/livestockRoutes';
import listingRoutes from './routes/listingRoutes';
import cartRoutes from './routes/cartRoutes';
import orderRoutes from './routes/orderRoutes';
import statsRoutes from './routes/statsRoutes';
import activityRoutes from './routes/activityRoutes';
import inventoryRoutes from './routes/InventoryRoute';
import notificationRoutes from './routes/notificationRoutes';
import chatRoutes from './routes/chatRoutes';
import adminRoutes from './routes/adminRoutes';

dotenv.config();

const app = express();
const prisma = new PrismaClient();

const clientOrigin = process.env.CLIENT_ORIGIN;
app.use(
  cors(
    clientOrigin
      ? { origin: clientOrigin, credentials: true }
      : undefined
  )
);
app.use(express.json({ limit: '50mb' }));

// Attach prisma to req
app.use((req, _res, next) => {
  (req as any).prisma = prisma;
  next();
});

// Test endpoint
app.get('/api/test', (_req, res) => {
  res.json({ message: 'Server is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/livestock', livestockRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);

// Serve Vite build (same Render service for API + UI)
const clientDistCandidates = [
  path.resolve(__dirname, '../public'), // preferred: copied into server/public at build time
  path.resolve(__dirname, '../../client/dist'), // server/dist -> repo/client/dist
  path.resolve(process.cwd(), '../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
];
const clientDist = clientDistCandidates.find((dir) =>
  fs.existsSync(path.join(dir, 'index.html'))
);

if (clientDist) {
  console.log(`Serving frontend from ${clientDist}`);
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
} else {
  console.warn(
    'Frontend build not found. Checked:',
    clientDistCandidates.join(' | ')
  );
  app.get('/', (_req, res) => {
    res.status(404).json({
      message: 'Frontend build not found. Ensure client was built and NODE_ENV/static paths are correct.',
      checked: clientDistCandidates,
    });
  });
}

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err);
  if (err?.code === 'P1001') {
    return res.status(503).json({ message: 'Database temporarily unavailable. Please try again.' });
  }
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection (server kept running):', reason);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
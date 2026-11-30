import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB } from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import userRoutes from './routes/userRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import maintenanceRoutes from './routes/maintenanceRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import screenRoutes from './routes/screenRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import { socketAuthMiddleware } from './middleware/socketAuthMiddleware.js';
import { setSocketIO } from './utils/socketEmitter.js';
import { ROLES } from './config/rbac.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/assets', assetRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/maintenance', maintenanceRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/notices', noticeRoutes);
  app.use('/api/display-screens', screenRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/ai', aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export async function startServer() {
  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  app.set('io', io);
  setSocketIO(io);

  // Authenticate every Socket.IO connection using the same JWT logic as HTTP middleware
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    const user = socket.user;

    // Auto-join personal notification room
    socket.join(`user:${user._id}`);

    // Role-based room assignment
    if (user.role === ROLES.SUPER_ADMIN) {
      socket.join('institution-wide');
    } else if (user.department) {
      socket.join(`department:${user.department}`);
    }

    socket.on('disconnect', () => {
      // Cleanup is automatic; rooms are cleared by Socket.IO on disconnect
    });
  });

  try {
    await connectDB();
    console.log('MongoDB connected');
  } catch (err) {
    console.warn(`MongoDB connection pending: ${err.message}`);
  }

  const port = Number(process.env.PORT) || 5000;
  return new Promise((resolve) => {
    server.listen(port, () => {
      console.log(`Server listening on http://localhost:${port}`);

      const shutdown = async (signal) => {
        console.log(`\nReceived ${signal}. Shutting down gracefully...`);
        try {
          io.close();
          server.close(async () => {
            await mongoose.disconnect();
            console.log('Database disconnected. Process terminated.');
            process.exit(0);
          });
        } catch {
          process.exit(0);
        }
      };

      process.on('SIGTERM', () => shutdown('SIGTERM'));
      process.on('SIGINT', () => shutdown('SIGINT'));

      resolve({ app, server, io });
    });
  });
}

// Start automatically when executed directly (not imported by tests)
const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectExecution) {
  startServer();
}

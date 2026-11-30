import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose.
 * Throws if connection fails so callers can handle startup policy cleanly.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: process.env.NODE_ENV === 'production' ? 10000 : 3000,
    });
    return conn;
  } catch (err) {
    const localUri = 'mongodb://127.0.0.1:27017/smart_campus_ams';
    if (process.env.NODE_ENV !== 'production' && uri !== localUri) {
      console.warn(`Primary database connection failed (${err.message}). Connecting to local MongoDB at ${localUri}...`);
      return mongoose.connect(localUri, {
        serverSelectionTimeoutMS: 2000,
      });
    }
    throw err;
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

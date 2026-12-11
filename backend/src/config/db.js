import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

/**
 * Returns the human-readable Mongoose connection state.
 */
export const getDatabaseState = () => {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
};

/**
 * Registers Mongoose connection lifecycle listeners once.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) return;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected.');
  });

  listenersRegistered = true;
};

/**
 * Connects to MongoDB using the MONGO_URI environment variable.
 * Registers connection event handlers and propagates errors cleanly.
 */
export const connectDatabase = async (uriOverride) => {
  const mongoUri = (uriOverride ?? process.env.MONGO_URI)?.trim();

  if (!mongoUri) {
    console.warn('MONGO_URI is not defined. Skipping MongoDB connection.');
    return false;
  }

  registerConnectionListeners();

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    throw error;
  }
};

/**
 * Gracefully closes the active Mongoose connection if open.
 */
export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

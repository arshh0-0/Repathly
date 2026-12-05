import mongoose from "mongoose";

/**
 * Connects to MongoDB using MONGODB_URI.
 * Throws an error if the URI is missing or connection fails so server startup aborts.
 */
export async function connectDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || !mongoUri.trim()) {
    throw new Error("MONGODB_URI environment variable is required.");
  }

  await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

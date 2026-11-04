import mongoose from 'mongoose';

// Connects to MongoDB using the MONGO_URI environment variable.
// Kept separate from app.js so the Express app can be tested with Supertest.
export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/car_ecommerce';
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

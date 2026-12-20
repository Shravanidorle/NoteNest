const mongoose = require("mongoose");

/**
 * Connects to MongoDB using the MONGO_URI environment variable.
 * Returns true if connected, false if skipped or failed (so the server
 * can still report clear health status during setup or outages).
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (
    !mongoUri ||
    mongoUri.includes("<") ||
    mongoUri.includes("YOUR_MONGODB_ATLAS_URI")
  ) {
    console.warn(
      "[DB] MONGO_URI is not configured yet. Update server/.env with your MongoDB Atlas connection string.",
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      // Fail quickly (5s) with a readable error if Atlas network access blocks us
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    return false;
  }
};

/**
 * Helper to translate Mongoose's numeric readyState into a readable string.
 */
const getDBStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
};

module.exports = { connectDB, getDBStatus };

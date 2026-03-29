import mongoose from "mongoose";

// Load environment variables
const { MONGO_URI } = process.env;

/**
 * Asynchronously connects to the MongoDB database using the provided MONGO_URI.
 *
 * @throws {Error} If the MONGO_URI is not found.
 * @throws {Error} If there is an issue connecting to the database.
 *
 * @remarks
 * This function logs the environment and the connection URI (excluding the username and password).
 * It attempts to connect to the MongoDB cluster using Mongoose and logs the connection status.
 */
export const connectdb = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGO_URI not found!");
    }
    mongoose.connect(MONGO_URI, {}).then(() => {
      console.log(`Database Connected! -  ${mongoose.connection.host}`);
    });
  } catch (e: any) {
    console.log("Could not connect", e.message);
  }
};

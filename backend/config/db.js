const mongoose = require('mongoose');

// Fail database operations a bit faster than the default 10s when the
// connection is down, so the API returns a useful error instead of hanging.
mongoose.set('bufferTimeoutMS', 8000);

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('[DB] MONGODB_URI is not set. The API cannot use the database.');
    console.error('[DB] Add MONGODB_URI to the backend environment variables and redeploy.');
    return null;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    console.error('[DB] Check that MONGODB_URI is correct and that this server\'s IP is allowlisted in MongoDB Atlas (Network Access).');
    return null;
  }
};

const isDbConnected = () => mongoose.connection.readyState === 1;

// True while connected *or* still connecting (readyState 1 or 2). Used to avoid
// returning a false "unavailable" during the short startup connection window.
const isDbAvailable = () => [1, 2].includes(mongoose.connection.readyState);

module.exports = connectDB;
module.exports.isDbConnected = isDbConnected;
module.exports.isDbAvailable = isDbAvailable;

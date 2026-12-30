require('dotenv').config();

function required(name, fallback) {
  const value = process.env[name] || fallback;
  if (!value) throw new Error(`${name} est obligatoire`);
  return value;
}

module.exports = {
  port: Number(process.env.PORT || 8085),
  mongoUri: required('MONGO_URI'),
  mongoServerSelectionTimeoutMs: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS || 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:8081',
};

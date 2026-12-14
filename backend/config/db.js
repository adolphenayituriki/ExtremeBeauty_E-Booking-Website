const mongoose = require('mongoose');

async function repairLoyaltyIndexes(conn) {
  try {
    const db = conn?.connection?.db;
    if (!db) return;
    const collections = await db.listCollections({ name: 'loyaltymembers' }).toArray();
    if (!collections.length) return;
    const indexes = await db.collection('loyaltymembers').indexes();
    const stale = indexes.find((idx) => idx.name === 'referralCode_1');
    if (stale) {
      await db.collection('loyaltymembers').dropIndex('referralCode_1');
      console.log('[DB] Dropped stale loyaltymembers.referralCode_1 index');
    }
  } catch (error) {
    console.warn(`[DB] Loyalty index check skipped: ${error.message}`);
  }
}

// Fail database operations a bit faster than the default 10s when the
// connection is down, so the API returns a useful error instead of hanging.
mongoose.set('bufferTimeoutMS', 8000);

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/extreme_beauty';
const RETRY_INTERVAL_MS = 30000;
const SELECTION_TIMEOUT_MS = 4000;
const ATTEMPT_TIMEOUT_MS = 8000;

const state = {
  mode: null,
  name: null,
  host: null,
  attempting: false,
  retryTimer: null,
};

function describe(uri) {
  try {
    // Connection strings may list several hosts (host1:27017,host2:27017,...),
    // which the WHATWG URL parser rejects, so parse the authority manually.
    const authority = uri.replace(/^mongodb(?:\+srv)?:\/\//i, '');
    const afterAt = authority.includes('@')
      ? authority.slice(authority.lastIndexOf('@') + 1)
      : authority;
    const [hostSection, ...pathParts] = afterAt.split('/');
    let host = hostSection.split(',')[0].replace(/:\d+$/, '') || 'unknown';
    if (host.endsWith('.mongodb.net')) host = 'MongoDB Atlas';
    const dbName = (pathParts.join('/').split('?')[0] || '').trim() || '(default)';
    return { host, name: dbName };
  } catch {
    return { host: 'unknown', name: 'unknown' };
  }
}

// Build the list of databases to try, in order. Development prefers the local
// server so the site works with no internet; production prefers the live URI.
// Set MONGODB_PREFER=local|remote to force the order.
function buildCandidates() {
  const remote = (process.env.MONGODB_URI || '').trim();
  const local = (process.env.MONGODB_LOCAL_URI || '').trim() || DEFAULT_LOCAL_URI;
  const prefer = (process.env.MONGODB_PREFER || '').trim().toLowerCase();
  const isProduction = process.env.NODE_ENV === 'production';

  const order = prefer === 'local' || prefer === 'remote'
    ? prefer
    : (isProduction ? 'remote' : 'local');

  const candidates = [];
  const add = (mode, uri) => {
    if (!uri) return;
    if (candidates.some((candidate) => candidate.uri === uri)) return;
    candidates.push({ mode, uri });
  };

  if (order === 'local') {
    add('local', local);
    add('remote', remote);
  } else {
    add('remote', remote);
    add('local', local);
  }

  return candidates;
}

function stopRetry() {
  if (state.retryTimer) {
    clearInterval(state.retryTimer);
    state.retryTimer = null;
  }
}

function scheduleRetry() {
  if (state.retryTimer) return;
  state.retryTimer = setInterval(() => {
    if (mongoose.connection.readyState === 0 && !state.attempting) {
      connectDB();
    }
  }, RETRY_INTERVAL_MS);
  if (typeof state.retryTimer.unref === 'function') state.retryTimer.unref();
}

const connectDB = async () => {
  if (state.attempting) return null;
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  const candidates = buildCandidates();
  if (!candidates.length) {
    console.error('[DB] No database URI configured.');
    console.error('[DB] Set MONGODB_URI (live) and/or MONGODB_LOCAL_URI (local) in the backend environment.');
    return null;
  }

  state.attempting = true;
  const orderLabel = candidates.map((candidate) => candidate.mode).join(' -> ');
  console.log(`[DB] Connection order: ${orderLabel} (override with MONGODB_PREFER=local|remote)`);

  try {
    for (const candidate of candidates) {
      const { host, name } = describe(candidate.uri);
      console.log(`[DB] Trying ${candidate.mode} database (${name} @ ${host})...`);

      try {
        const attempt = mongoose.connect(candidate.uri, {
          serverSelectionTimeoutMS: SELECTION_TIMEOUT_MS,
          connectTimeoutMS: SELECTION_TIMEOUT_MS,
          socketTimeoutMS: 45000,
        });
        // A blocked or offline host can keep DNS/TLS retrying longer than the
        // selection timeout, so cap every attempt and move to the next URI.
        attempt.catch(() => { /* handled below; avoids unhandled rejection on timeout */ });
        const conn = await Promise.race([
          attempt,
          new Promise((_, reject) => {
            setTimeout(() => reject(new Error(`timed out after ${ATTEMPT_TIMEOUT_MS}ms`)), ATTEMPT_TIMEOUT_MS).unref();
          }),
        ]);

        state.mode = candidate.mode;
        state.name = conn.connection.name;
        state.host = conn.connection.host;
        stopRetry();
        console.log(`[DB] Connected to ${candidate.mode} database: ${conn.connection.name} @ ${conn.connection.host}`);
        await repairLoyaltyIndexes(conn);
        return conn;
      } catch (error) {
        console.error(`[DB] ${candidate.mode} database unavailable: ${error.message}`);
        try { await mongoose.disconnect(); } catch { /* no active connection */ }
      }
    }

    console.error('[DB] No database could be reached. Check that local MongoDB is running or that');
    console.error('[DB] MONGODB_URI is correct and this server IP is allowlisted in Atlas. Retrying every 30s.');
    scheduleRetry();
    return null;
  } finally {
    state.attempting = false;
  }
};

const isDbConnected = () => mongoose.connection.readyState === 1;

// True while connected, still connecting, or actively failing over to the next
// database. Avoids a false "unavailable" during the startup switch.
const isDbAvailable = () => [1, 2].includes(mongoose.connection.readyState) || state.attempting;

const dbInfo = () => ({
  mode: state.mode,
  name: state.name || mongoose.connection.name || null,
  host: state.host || mongoose.connection.host || null,
  connected: isDbConnected(),
});

mongoose.connection.on('disconnected', () => {
  if (isDbConnected() || state.attempting) return;
  console.warn('[DB] Lost database connection. Retrying every 30s.');
  scheduleRetry();
});

mongoose.connection.on('error', (error) => {
  console.error(`[DB] Connection error: ${error.message}`);
});

module.exports = connectDB;
module.exports.isDbConnected = isDbConnected;
module.exports.isDbAvailable = isDbAvailable;
module.exports.dbInfo = dbInfo;

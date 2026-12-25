const HOUR = 60 * 60 * 1000;
const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || 'unknown';

// Small in-memory limiter (per server instance): at most `max` requests an hour per connection.
// countIf decides which responses use up the allowance.
const makeLimiter = ({ max, message, countIf = () => true }) => {
  const hits = new Map();
  return (req, res, next) => {
    const ip = clientIp(req);
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
    if (recent.length >= max) return res.status(429).json({ success: false, message });
    hits.set(ip, recent);
    res.on('finish', () => {
      if (!countIf(res)) return;
      if (hits.size > 5000) hits.clear(); // keep memory bounded
      hits.set(ip, [...(hits.get(ip) || []), Date.now()]);
    });
    return next();
  };
};

module.exports = { makeLimiter, clientIp };

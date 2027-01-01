const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const connectDB = require('./config/db');
const { isDbConnected, isDbAvailable, dbInfo } = require('./config/db');
const bookingRoutes = require('./routes/bookings');
const contactRoutes = require('./routes/contacts');
const feedbackRoutes = require('./routes/feedback');
const adminRoutes = require('./routes/admin');
const serviceRoutes = require('./routes/services');
const contentRoutes = require('./routes/contents');
const statsRoutes = require('./routes/stats');
const otpRoutes = require('./routes/otp');
const uploadRoutes = require('./routes/upload');
const loyaltyRoutes = require('./routes/loyalty');
const loyaltyAdminRoutes = require('./routes/loyaltyAdmin');
const premiumRoutes = require('./routes/premium');
const premiumAdminRoutes = require('./routes/premiumAdmin');

const app = express();

connectDB();

app.use(cors());
// Photos uploaded in the admin are saved inside these requests; the default limit is 100 KB.
app.use(['/api/content', '/api/services'], express.json({ limit: '8mb' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.url}`);
  next();
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Don't let requests hang for 10s with a vague buffering timeout when the
// database is unreachable. Return a clear 503 instead.
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (!isDbAvailable()) {
    return res.status(503).json({
      success: false,
      message: 'Database unavailable. The API cannot reach MongoDB — check MONGODB_LOCAL_URI (local) or MONGODB_URI and the Atlas IP allowlist (live).',
    });
  }
  next();
});

app.use('/api/bookings', bookingRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/admin/otp', otpRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/admin/loyalty', loyaltyAdminRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/admin/premium', premiumAdminRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Extreme Beauty API is running',
    database: isDbConnected() ? 'connected' : 'disconnected',
    db: dbInfo(),
  });
});

// Only serve the built frontend if it actually exists (single-service
// deployments). When the frontend is deployed separately (e.g. Vercel) the
// build folder is absent, so we skip static serving to avoid noisy ENOENT logs.
const frontendBuild = path.join(__dirname, '../frontend/build');
if (process.env.NODE_ENV === 'production' && fs.existsSync(path.join(frontendBuild, 'app.html'))) {
  app.use(express.static(frontendBuild));
  app.get('*', (req, res) => {
    if (req.url.startsWith('/api/')) {
      return res.status(404).json({ message: 'API endpoint not found' });
    }
    // app.html is the empty app shell; index.html is the prerendered home page.
    res.sendFile(path.join(frontendBuild, 'app.html'));
  });
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

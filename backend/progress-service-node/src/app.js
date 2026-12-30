const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const progressRoutes = require('./routes/progress.routes');
const certificateRoutes = require('./routes/certificate.routes');
const errorHandler = require('./middleware/error-handler');

const app = express();

app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/progress', progressRoutes);
app.use('/api/certificates', certificateRoutes);
app.use(errorHandler);

module.exports = app;

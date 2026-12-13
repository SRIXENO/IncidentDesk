const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const apiRoutes = require('./routes');
const ApiError = require('./utils/ApiError');
const requestIdMiddleware = require('./middleware/requestId.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

// Correlation ID on every request for structured debugging
app.use(requestIdMiddleware);

// Security & performance middleware (allow Swagger UI assets cleanly)
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(compression());

const allowedOrigins = env.CLIENT_URL.split(',').map((origin) => origin.trim());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (Postman, curl, Supertest) or whitelisted origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  })
);

app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV !== 'test') {
  morgan.token('req-id', (req) => req.id || '-');
  app.use(
    morgan(
      env.NODE_ENV === 'production'
        ? ':req-id :method :url :status :res[content-length] - :response-time ms'
        : '[:req-id] :method :url :status :response-time ms'
    )
  );
}

// Interactive OpenAPI / Swagger documentation
app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(swaggerSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { logger, requestLogger } = require('./utils/logger');
const { errorResponse } = require('./utils/responseFormatter');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.use('/api', routes);

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Co-op Bank Customer Transaction API',
    version: '1.0.0',
    documentation: {
      endpoints: {
        customers: {
          create: 'POST /api/customers',
          getAll: 'GET /api/customers',
          getById: 'GET /api/customers/:id',
          update: 'PUT /api/customers/:id'
        },
        accounts: {
          create: 'POST /api/accounts',
          getBalance: 'GET /api/accounts/:accountNumber/balance',
          getDetails: 'GET /api/accounts/:accountNumber',
          getCustomerAccounts: 'GET /api/accounts/customer/:customerId'
        },
        transactions: {
          create: 'POST /api/transactions',
          transfer: 'POST /api/transactions/transfer',
          getByRef: 'GET /api/transactions/:transactionRef',
          getHistory: 'GET /api/transactions/account/:accountNumber'
        },
        health: 'GET /api/health'
      }
    },
    timestamp: new Date().toISOString()
  });
});

app.use((req, res) => {
  logger.warn('Route not found', { path: req.path, method: req.method });
  return errorResponse(
    res,
    404,
    `Route ${req.method} ${req.path} not found`,
    null,
    'ROUTE_NOT_FOUND'
  );
});

app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path
  });

  return errorResponse(
    res,
    500,
    'An unexpected error occurred. Please try again later.',
    process.env.NODE_ENV === 'development' ? { error: err.message } : null,
    'INTERNAL_SERVER_ERROR'
  );
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, HOST, () => {
  logger.info(`Co-op Bank API Server started`, {
    port: PORT,
    host: HOST,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   Co-op Bank Customer Transaction API                     ║
║                                                           ║
║   Server running on: http://${HOST}:${PORT}                  ║
║                                                           ║
║   Available Endpoints:                                    ║
║   POST   /api/customers          - Register customer      ║
║   GET    /api/customers          - List customers         ║
║   GET    /api/customers/:id      - Get customer           ║
║   POST   /api/accounts           - Create account         ║
║   GET    /api/accounts/:no/balance - Get balance          ║
║   POST   /api/transactions       - Deposit/Withdraw       ║
║   POST   /api/transactions/transfer - Funds transfer      ║
║   GET    /api/health             - Health check           ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;

const express = require('express');
const router = express.Router();

const customerRoutes = require('./customer.routes');
const accountRoutes = require('./account.routes');
const transactionRoutes = require('./transaction.routes');

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Co-op Bank API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

router.use('/customers', customerRoutes);
router.use('/accounts', accountRoutes);
router.use('/transactions', transactionRoutes);

module.exports = router;

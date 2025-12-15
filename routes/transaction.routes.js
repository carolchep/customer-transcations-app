const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transaction.controller');
const { validate, transactionSchema, transferSchema } = require('../middleware/validation');

router.post('/', validate(transactionSchema), transactionController.createTransaction);
router.post('/transfer', validate(transferSchema), transactionController.transferFunds);
router.get('/:transactionRef', transactionController.getTransaction);
router.get('/account/:accountNumber', transactionController.getTransactionHistory);

module.exports = router;

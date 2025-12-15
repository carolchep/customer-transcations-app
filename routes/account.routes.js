const express = require('express');
const router = express.Router();
const accountController = require('../controllers/account.controller');
const { validate, accountSchema } = require('../middleware/validation');

router.post('/', validate(accountSchema), accountController.createAccount);
router.get('/:accountNumber/balance', accountController.getBalance);
router.get('/customer/:customerId', accountController.getCustomerAccounts);
router.get('/:accountNumber', accountController.getAccount);

module.exports = router;

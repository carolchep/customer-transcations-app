const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { validate, customerSchema } = require('../middleware/validation');

/**
 * Customer Routes
 * Base path: /api/customers
 */

router.post('/', validate(customerSchema), customerController.createCustomer);

router.get('/', customerController.getAllCustomers);

router.get('/:id', customerController.getCustomerById);

router.put('/:id', customerController.updateCustomer);

module.exports = router;

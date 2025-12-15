const customerService = require('../services/customer.service');
const { successResponse, errorResponse, formatCustomer } = require('../utils/responseFormatter');
const { logger } = require('../utils/logger');

const createCustomer = async (req, res) => {
  try {
    logger.info('Customer registration request received');

    const existingCustomer = await customerService.getCustomerByEmail(req.body.email);
    if (existingCustomer) {
      return errorResponse(
        res,
        409,
        'A customer with this email already exists',
        null,
        'DUPLICATE_EMAIL'
      );
    }

    const customer = await customerService.createCustomer(req.body);
    const formattedCustomer = formatCustomer(customer);

    return successResponse(
      res,
      201,
      'Customer registered successfully! Your account has been created.',
      formattedCustomer
    );
  } catch (error) {
    logger.error('Customer registration failed', { error: error.message });

    if (error.code === 'P2002') {
      return errorResponse(
        res,
        409,
        'A customer with this ID number or email already exists',
        null,
        'DUPLICATE_RECORD'
      );
    }

    return errorResponse(
      res,
      500,
      'An error occurred while registering the customer. Please try again.',
      null,
      'REGISTRATION_ERROR'
    );
  }
};

const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    logger.info('Fetching customer details', { customerId: id });

    const customer = await customerService.getCustomerById(id);

    if (!customer) {
      return errorResponse(
        res,
        404,
        'Customer not found. Please check the customer ID and try again.',
        null,
        'CUSTOMER_NOT_FOUND'
      );
    }

    const formattedCustomer = formatCustomer(customer);

    return successResponse(
      res,
      200,
      'Customer details retrieved successfully',
      formattedCustomer
    );
  } catch (error) {
    logger.error('Failed to fetch customer', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving customer details',
      null,
      'FETCH_ERROR'
    );
  }
};

const getAllCustomers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    logger.info('Fetching all customers', { page, limit });

    const result = await customerService.getAllCustomers(page, limit);
    const formattedCustomers = result.customers.map(formatCustomer);

    return successResponse(
      res,
      200,
      'Customers retrieved successfully',
      formattedCustomers,
      result.pagination
    );
  } catch (error) {
    logger.error('Failed to fetch customers', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving customers',
      null,
      'FETCH_ERROR'
    );
  }
};

const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    logger.info('Updating customer', { customerId: id });

    const existingCustomer = await customerService.getCustomerById(id);
    if (!existingCustomer) {
      return errorResponse(
        res,
        404,
        'Customer not found',
        null,
        'CUSTOMER_NOT_FOUND'
      );
    }

    const customer = await customerService.updateCustomer(id, req.body);
    const formattedCustomer = formatCustomer(customer);

    return successResponse(
      res,
      200,
      'Customer details updated successfully',
      formattedCustomer
    );
  } catch (error) {
    logger.error('Failed to update customer', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while updating customer details',
      null,
      'UPDATE_ERROR'
    );
  }
};

module.exports = {
  createCustomer,
  getCustomerById,
  getAllCustomers,
  updateCustomer
};

const Joi = require('joi');
const { errorResponse } = require('../utils/responseFormatter');
const { logger } = require('../utils/logger');

const customerSchema = Joi.object({
  firstName: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'First name must be at least 2 characters',
      'string.max': 'First name cannot exceed 100 characters',
      'any.required': 'First name is required'
    }),
  lastName: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Last name must be at least 2 characters',
      'string.max': 'Last name cannot exceed 100 characters',
      'any.required': 'Last name is required'
    }),
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email address is required'
    }),
  phone: Joi.string()
    .pattern(/^(\+254|0)?[17]\d{8}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid Kenyan phone number (e.g., 0712345678 or +254712345678)',
      'any.required': 'Phone number is required'
    }),
  idNumber: Joi.string()
    .min(6)
    .max(50)
    .required()
    .messages({
      'string.min': 'ID number must be at least 6 characters',
      'any.required': 'ID number is required'
    }),
  address: Joi.string()
    .max(500)
    .optional()
});

const accountSchema = Joi.object({
  customerId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Customer ID must be a number',
      'number.positive': 'Customer ID must be a positive number',
      'any.required': 'Customer ID is required'
    }),
  accountType: Joi.string()
    .valid('SAVINGS', 'CURRENT', 'FIXED_DEPOSIT')
    .default('SAVINGS')
    .messages({
      'any.only': 'Account type must be SAVINGS, CURRENT, or FIXED_DEPOSIT'
    }),
  initialDeposit: Joi.number()
    .min(0)
    .default(0)
    .messages({
      'number.min': 'Initial deposit cannot be negative'
    }),
  currency: Joi.string()
    .length(3)
    .default('KES')
    .messages({
      'string.length': 'Currency must be a 3-letter code (e.g., KES, USD)'
    })
});

const transactionSchema = Joi.object({
  accountNumber: Joi.string()
    .required()
    .messages({
      'any.required': 'Account number is required'
    }),
  transactionType: Joi.string()
    .valid('DEPOSIT', 'WITHDRAWAL')
    .required()
    .messages({
      'any.only': 'Transaction type must be DEPOSIT or WITHDRAWAL',
      'any.required': 'Transaction type is required'
    }),
  amount: Joi.number()
    .positive()
    .precision(2)
    .required()
    .messages({
      'number.positive': 'Amount must be greater than 0',
      'any.required': 'Amount is required'
    }),
  description: Joi.string()
    .max(500)
    .optional(),
  currency: Joi.string()
    .length(3)
    .default('KES')
});

const transferSchema = Joi.object({
  senderAccountNumber: Joi.string()
    .required()
    .messages({
      'any.required': 'Sender account number is required'
    }),
  receiverAccountNumber: Joi.string()
    .required()
    .messages({
      'any.required': 'Receiver account number is required'
    }),
  amount: Joi.number()
    .positive()
    .precision(2)
    .max(1000000)
    .required()
    .messages({
      'number.positive': 'Transfer amount must be greater than 0',
      'number.max': 'Transfer amount cannot exceed 1,000,000 per transaction',
      'any.required': 'Transfer amount is required'
    }),
  description: Joi.string()
    .max(500)
    .optional()
    .default('Funds Transfer'),
  currency: Joi.string()
    .length(3)
    .default('KES')
}).custom((value, helpers) => {
  if (value.senderAccountNumber === value.receiverAccountNumber) {
    return helpers.error('custom.sameAccount');
  }
  return value;
}).messages({
  'custom.sameAccount': 'Sender and receiver accounts cannot be the same'
});

const balanceInquirySchema = Joi.object({
  accountNumber: Joi.string()
    .required()
    .messages({
      'any.required': 'Account number is required'
    })
});

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Validation failed', {
        path: req.path,
        errors: validationErrors
      });

      return errorResponse(
        res,
        400,
        'Validation failed. Please check your input.',
        validationErrors,
        'VALIDATION_ERROR'
      );
    }

    req.body = value;
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Parameter validation failed', {
        path: req.path,
        errors: validationErrors
      });

      return errorResponse(
        res,
        400,
        'Invalid request parameters',
        validationErrors,
        'PARAM_VALIDATION_ERROR'
      );
    }

    req.params = value;
    next();
  };
};

module.exports = {
  validate,
  validateParams,
  customerSchema,
  accountSchema,
  transactionSchema,
  transferSchema,
  balanceInquirySchema
};

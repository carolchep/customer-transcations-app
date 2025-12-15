const accountService = require('../services/account.service');
const { successResponse, errorResponse, formatBalance } = require('../utils/responseFormatter');
const { logger } = require('../utils/logger');

const createAccount = async (req, res) => {
  try {
    logger.info('Account creation request received');

    const account = await accountService.createAccount(req.body);

    return successResponse(
      res,
      201,
      'Account created successfully!',
      {
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        balance: `${account.currency} ${parseFloat(account.balance).toFixed(2)}`,
        currency: account.currency,
        status: 'Active',
        customerName: `${account.customer.firstName} ${account.customer.lastName}`,
        createdAt: account.createdAt
      }
    );
  } catch (error) {
    logger.error('Account creation failed', { error: error.message });

    if (error.message === 'Customer not found') {
      return errorResponse(
        res,
        404,
        'Customer not found. Please register as a customer first.',
        null,
        'CUSTOMER_NOT_FOUND'
      );
    }

    return errorResponse(
      res,
      500,
      'An error occurred while creating the account',
      null,
      'ACCOUNT_CREATION_ERROR'
    );
  }
};

const getBalance = async (req, res) => {
  try {
    const { accountNumber } = req.params;
    logger.info('Balance inquiry request', { accountNumber });

    const account = await accountService.getAccountBalance(accountNumber);

    if (!account) {
      return errorResponse(
        res,
        404,
        'Account not found. Please verify your account number.',
        null,
        'ACCOUNT_NOT_FOUND'
      );
    }

    if (!account.isActive) {
      return errorResponse(
        res,
        403,
        'This account is currently inactive. Please contact support.',
        null,
        'ACCOUNT_INACTIVE'
      );
    }

    const balanceInfo = formatBalance(account);

    return successResponse(
      res,
      200,
      'Balance retrieved successfully',
      {
        ...balanceInfo,
        customerName: `${account.customer.firstName} ${account.customer.lastName}`,
        customerEmail: account.customer.email
      }
    );
  } catch (error) {
    logger.error('Balance inquiry failed', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving your balance',
      null,
      'BALANCE_INQUIRY_ERROR'
    );
  }
};

const getCustomerAccounts = async (req, res) => {
  try {
    const { customerId } = req.params;
    logger.info('Fetching customer accounts', { customerId });

    const accounts = await accountService.getCustomerAccounts(customerId);

    if (accounts.length === 0) {
      return errorResponse(
        res,
        404,
        'No accounts found for this customer',
        null,
        'NO_ACCOUNTS_FOUND'
      );
    }

    const formattedAccounts = accounts.map(acc => ({
      accountNumber: acc.accountNumber,
      accountType: acc.accountType,
      balance: {
        amount: parseFloat(acc.balance),
        formatted: `${acc.currency} ${parseFloat(acc.balance).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
        currency: acc.currency
      },
      status: acc.isActive ? 'Active' : 'Inactive',
      createdAt: acc.createdAt
    }));

    return successResponse(
      res,
      200,
      'Customer accounts retrieved successfully',
      formattedAccounts,
      { totalAccounts: accounts.length }
    );
  } catch (error) {
    logger.error('Failed to fetch customer accounts', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving accounts',
      null,
      'FETCH_ERROR'
    );
  }
};

const getAccount = async (req, res) => {
  try {
    const { accountNumber } = req.params;
    logger.info('Fetching account details', { accountNumber });

    const account = await accountService.getAccountByNumber(accountNumber);

    if (!account) {
      return errorResponse(
        res,
        404,
        'Account not found. Please verify your account number.',
        null,
        'ACCOUNT_NOT_FOUND'
      );
    }

    return successResponse(
      res,
      200,
      'Account details retrieved successfully',
      {
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        balance: {
          amount: parseFloat(account.balance),
          formatted: `${account.currency} ${parseFloat(account.balance).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
          currency: account.currency
        },
        status: account.isActive ? 'Active' : 'Inactive',
        customerName: `${account.customer.firstName} ${account.customer.lastName}`,
        customerEmail: account.customer.email,
        createdAt: account.createdAt
      }
    );
  } catch (error) {
    logger.error('Failed to fetch account', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving account details',
      null,
      'FETCH_ERROR'
    );
  }
};

module.exports = {
  createAccount,
  getBalance,
  getAccount,
  getCustomerAccounts
};

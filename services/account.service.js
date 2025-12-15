const prisma = require('./prisma.service');
const { logger } = require('../utils/logger');
const { generateAccountNumber } = require('./customer.service');

/**
 * Account Service
 * Handles all account-related database operations
 */

const createAccount = async (accountData) => {
  logger.info('Creating new account', { customerId: accountData.customerId });

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: accountData.customerId }
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const account = await prisma.account.create({
      data: {
        accountNumber: generateAccountNumber(),
        accountType: accountData.accountType || 'SAVINGS',
        balance: accountData.initialDeposit || 0,
        currency: accountData.currency || 'KES',
        isActive: true,
        customerId: accountData.customerId
      },
      include: {
        customer: true
      }
    });

    logger.info('Account created successfully', { 
      accountNumber: account.accountNumber,
      customerId: account.customerId 
    });

    return account;
  } catch (error) {
    logger.error('Failed to create account', { 
      error: error.message, 
      customerId: accountData.customerId 
    });
    throw error;
  }
};

const getAccountByNumber = async (accountNumber) => {
  logger.info('Fetching account', { accountNumber });

  try {
    const account = await prisma.account.findUnique({
      where: { accountNumber },
      include: {
        customer: true
      }
    });

    if (!account) {
      logger.warn('Account not found', { accountNumber });
      return null;
    }

    return account;
  } catch (error) {
    logger.error('Failed to fetch account', { 
      error: error.message, 
      accountNumber 
    });
    throw error;
  }
};

const getAccountBalance = async (accountNumber) => {
  logger.info('Fetching account balance', { accountNumber });

  try {
    const account = await prisma.account.findUnique({
      where: { accountNumber },
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!account) {
      logger.warn('Account not found for balance inquiry', { accountNumber });
      return null;
    }

    logger.info('Balance retrieved successfully', { 
      accountNumber,
      balance: account.balance.toString()
    });

    return account;
  } catch (error) {
    logger.error('Failed to fetch account balance', { 
      error: error.message, 
      accountNumber 
    });
    throw error;
  }
};

// Get all accounts for a customer
const getCustomerAccounts = async (customerId) => {
  logger.info('Fetching customer accounts', { customerId });

  try {
    const accounts = await prisma.account.findMany({
      where: { customerId: parseInt(customerId) },
      orderBy: { createdAt: 'desc' }
    });

    logger.info('Customer accounts retrieved', { 
      customerId, 
      count: accounts.length 
    });

    return accounts;
  } catch (error) {
    logger.error('Failed to fetch customer accounts', { 
      error: error.message, 
      customerId 
    });
    throw error;
  }
};

const updateAccountBalance = async (accountNumber, newBalance) => {
  logger.info('Updating account balance', { accountNumber });

  try {
    const account = await prisma.account.update({
      where: { accountNumber },
      data: { balance: newBalance }
    });

    logger.info('Balance updated successfully', { 
      accountNumber, 
      newBalance: newBalance.toString() 
    });

    return account;
  } catch (error) {
    logger.error('Failed to update account balance', { 
      error: error.message, 
      accountNumber 
    });
    throw error;
  }
};

const deactivateAccount = async (accountNumber) => {
  logger.info('Deactivating account', { accountNumber });

  try {
    const account = await prisma.account.update({
      where: { accountNumber },
      data: { isActive: false }
    });

    logger.info('Account deactivated successfully', { accountNumber });
    return account;
  } catch (error) {
    logger.error('Failed to deactivate account', { 
      error: error.message, 
      accountNumber 
    });
    throw error;
  }
};

module.exports = {
  createAccount,
  getAccountByNumber,
  getAccountBalance,
  getCustomerAccounts,
  updateAccountBalance,
  deactivateAccount
};


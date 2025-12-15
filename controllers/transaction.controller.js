const transactionService = require('../services/transaction.service');
const { successResponse, errorResponse, formatTransaction } = require('../utils/responseFormatter');
const { logger } = require('../utils/logger');

const createTransaction = async (req, res) => {
  try {
    const { accountNumber, transactionType, amount, description, currency } = req.body;
    
    logger.info('Transaction request received', { accountNumber, transactionType, amount });

    const result = await transactionService.createTransaction({
      accountNumber,
      transactionType,
      amount,
      description,
      currency
    });

    const formattedTransaction = formatTransaction(result.transaction);

    return successResponse(
      res,
      201,
      `${transactionType} of ${currency || 'KES'} ${parseFloat(amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })} completed successfully`,
      {
        transaction: formattedTransaction,
        accountSummary: {
          previousBalance: `${currency || 'KES'} ${result.previousBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
          newBalance: `${currency || 'KES'} ${result.newBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`
        }
      }
    );
  } catch (error) {
    logger.error('Transaction failed', { error: error.message });

    if (error.message === 'Account not found') {
      return errorResponse(
        res,
        404,
        'Account not found. Please verify your account number.',
        null,
        'ACCOUNT_NOT_FOUND'
      );
    }

    if (error.message.includes('Insufficient funds')) {
      return errorResponse(
        res,
        400,
        error.message,
        null,
        'INSUFFICIENT_FUNDS'
      );
    }

    if (error.message.includes('inactive')) {
      return errorResponse(
        res,
        403,
        error.message,
        null,
        'ACCOUNT_INACTIVE'
      );
    }

    return errorResponse(
      res,
      500,
      'Transaction failed. Please try again later.',
      null,
      'TRANSACTION_ERROR'
    );
  }
};

const transferFunds = async (req, res) => {
  try {
    const { senderAccountNumber, receiverAccountNumber, amount, description, currency } = req.body;
    
    logger.info('Funds transfer request received', { 
      from: senderAccountNumber, 
      to: receiverAccountNumber, 
      amount 
    });

    const result = await transactionService.transferFunds({
      senderAccountNumber,
      receiverAccountNumber,
      amount,
      description,
      currency
    });

    const formattedTransaction = formatTransaction(result.transaction);
    const currencyCode = currency || 'KES';

    return successResponse(
      res,
      201,
      `Transfer of ${currencyCode} ${parseFloat(amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })} to ${result.receiver.customerName} completed successfully`,
      {
        transaction: formattedTransaction,
        transferDetails: {
          sender: {
            accountNumber: result.sender.accountNumber,
            name: result.sender.customerName,
            previousBalance: `${currencyCode} ${result.sender.previousBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
            newBalance: `${currencyCode} ${result.sender.newBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`
          },
          receiver: {
            accountNumber: result.receiver.accountNumber,
            name: result.receiver.customerName
          },
          amount: {
            value: parseFloat(amount),
            formatted: `${currencyCode} ${parseFloat(amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`
          }
        }
      }
    );
  } catch (error) {
    logger.error('Funds transfer failed', { error: error.message });

    if (error.message === 'Sender account not found') {
      return errorResponse(
        res,
        404,
        'Sender account not found. Please verify your account number.',
        null,
        'SENDER_ACCOUNT_NOT_FOUND'
      );
    }

    if (error.message === 'Receiver account not found') {
      return errorResponse(
        res,
        404,
        'Receiver account not found. Please verify the account number.',
        null,
        'RECEIVER_ACCOUNT_NOT_FOUND'
      );
    }

    if (error.message.includes('Insufficient funds')) {
      return errorResponse(
        res,
        400,
        error.message,
        null,
        'INSUFFICIENT_FUNDS'
      );
    }

    if (error.message.includes('inactive')) {
      return errorResponse(
        res,
        403,
        error.message,
        null,
        'ACCOUNT_INACTIVE'
      );
    }

    return errorResponse(
      res,
      500,
      'Transfer failed. Please try again later.',
      null,
      'TRANSFER_ERROR'
    );
  }
};

const getTransaction = async (req, res) => {
  try {
    const { transactionRef } = req.params;
    logger.info('Transaction lookup request', { transactionRef });

    const transaction = await transactionService.getTransactionByRef(transactionRef);

    if (!transaction) {
      return errorResponse(
        res,
        404,
        'Transaction not found. Please verify the transaction reference.',
        null,
        'TRANSACTION_NOT_FOUND'
      );
    }

    const formattedTransaction = formatTransaction(transaction);

    return successResponse(
      res,
      200,
      'Transaction details retrieved successfully',
      formattedTransaction
    );
  } catch (error) {
    logger.error('Transaction lookup failed', { error: error.message });

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving transaction details',
      null,
      'FETCH_ERROR'
    );
  }
};

const getTransactionHistory = async (req, res) => {
  try {
    const { accountNumber } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    logger.info('Transaction history request', { accountNumber, page, limit });

    const result = await transactionService.getAccountTransactions(accountNumber, page, limit);
    const formattedTransactions = result.transactions.map(formatTransaction);

    return successResponse(
      res,
      200,
      'Transaction history retrieved successfully',
      {
        accountNumber,
        transactions: formattedTransactions
      },
      result.pagination
    );
  } catch (error) {
    logger.error('Transaction history fetch failed', { error: error.message });

    if (error.message === 'Account not found') {
      return errorResponse(
        res,
        404,
        'Account not found. Please verify your account number.',
        null,
        'ACCOUNT_NOT_FOUND'
      );
    }

    return errorResponse(
      res,
      500,
      'An error occurred while retrieving transaction history',
      null,
      'FETCH_ERROR'
    );
  }
};

module.exports = {
  createTransaction,
  transferFunds,
  getTransaction,
  getTransactionHistory
};

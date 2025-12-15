const prisma = require('./prisma.service');
const { logger } = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const generateTransactionRef = () => {
  const prefix = 'TXN';
  const timestamp = Date.now().toString(36).toUpperCase();
  const unique = uuidv4().slice(0, 8).toUpperCase();
  return `${prefix}${timestamp}${unique}`;
};

const createTransaction = async (transactionData) => {
  const { accountNumber, transactionType, amount, description, currency } = transactionData;
  
  logger.info('Creating transaction', { accountNumber, transactionType, amount });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { accountNumber }
      });

      if (!account) {
        throw new Error('Account not found');
      }

      if (!account.isActive) {
        throw new Error('Account is inactive. Please contact support.');
      }

      let newBalance;
      let transactionRef = generateTransactionRef();

      if (transactionType === 'DEPOSIT') {
        newBalance = parseFloat(account.balance) + parseFloat(amount);
      } else if (transactionType === 'WITHDRAWAL') {
        if (parseFloat(account.balance) < parseFloat(amount)) {
          throw new Error(`Insufficient funds. Available balance: ${account.currency} ${parseFloat(account.balance).toLocaleString()}`);
        }
        newBalance = parseFloat(account.balance) - parseFloat(amount);
      }

      await tx.account.update({
        where: { accountNumber },
        data: { balance: newBalance }
      });

      const transaction = await tx.transaction.create({
        data: {
          transactionRef,
          transactionType,
          amount: parseFloat(amount),
          currency: currency || 'KES',
          description: description || `${transactionType} transaction`,
          status: 'COMPLETED',
          completedAt: new Date(),
          senderAccountId: transactionType === 'WITHDRAWAL' ? account.id : null,
          receiverAccountId: transactionType === 'DEPOSIT' ? account.id : null
        },
        include: {
          senderAccount: true,
          receiverAccount: true
        }
      });

      logger.info('Transaction completed successfully', { 
        transactionRef,
        transactionType,
        amount,
        newBalance 
      });

      return {
        transaction,
        previousBalance: parseFloat(account.balance),
        newBalance
      };
    });

    return result;
  } catch (error) {
    logger.error('Transaction failed', { 
      error: error.message, 
      accountNumber,
      transactionType,
      amount 
    });
    throw error;
  }
};

const transferFunds = async (transferData) => {
  const { senderAccountNumber, receiverAccountNumber, amount, description, currency } = transferData;
  
  logger.info('Initiating funds transfer', { 
    from: senderAccountNumber, 
    to: receiverAccountNumber, 
    amount 
  });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const senderAccount = await tx.account.findUnique({
        where: { accountNumber: senderAccountNumber },
        include: { customer: true }
      });

      if (!senderAccount) {
        throw new Error('Sender account not found');
      }

      if (!senderAccount.isActive) {
        throw new Error('Sender account is inactive');
      }

      const receiverAccount = await tx.account.findUnique({
        where: { accountNumber: receiverAccountNumber },
        include: { customer: true }
      });

      if (!receiverAccount) {
        throw new Error('Receiver account not found');
      }

      if (!receiverAccount.isActive) {
        throw new Error('Receiver account is inactive');
      }

      const transferAmount = parseFloat(amount);
      const senderBalance = parseFloat(senderAccount.balance);

      if (senderBalance < transferAmount) {
        throw new Error(`Insufficient funds. Available balance: ${senderAccount.currency} ${senderBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
      }

      const senderNewBalance = senderBalance - transferAmount;
      const receiverNewBalance = parseFloat(receiverAccount.balance) + transferAmount;

      await tx.account.update({
        where: { accountNumber: senderAccountNumber },
        data: { balance: senderNewBalance }
      });

      await tx.account.update({
        where: { accountNumber: receiverAccountNumber },
        data: { balance: receiverNewBalance }
      });

      const transactionRef = generateTransactionRef();
      const transaction = await tx.transaction.create({
        data: {
          transactionRef,
          transactionType: 'TRANSFER',
          amount: transferAmount,
          currency: currency || 'KES',
          description: description || 'Funds Transfer',
          status: 'COMPLETED',
          completedAt: new Date(),
          senderAccountId: senderAccount.id,
          receiverAccountId: receiverAccount.id
        },
        include: {
          senderAccount: {
            include: { customer: true }
          },
          receiverAccount: {
            include: { customer: true }
          }
        }
      });

      logger.info('Funds transfer completed', { 
        transactionRef,
        from: senderAccountNumber,
        to: receiverAccountNumber,
        amount: transferAmount 
      });

      return {
        transaction,
        sender: {
          accountNumber: senderAccountNumber,
          customerName: `${senderAccount.customer.firstName} ${senderAccount.customer.lastName}`,
          previousBalance: senderBalance,
          newBalance: senderNewBalance
        },
        receiver: {
          accountNumber: receiverAccountNumber,
          customerName: `${receiverAccount.customer.firstName} ${receiverAccount.customer.lastName}`,
          previousBalance: parseFloat(receiverAccount.balance),
          newBalance: receiverNewBalance
        }
      };
    });

    return result;
  } catch (error) {
    logger.error('Funds transfer failed', { 
      error: error.message, 
      from: senderAccountNumber,
      to: receiverAccountNumber,
      amount 
    });
    throw error;
  }
};

const getTransactionByRef = async (transactionRef) => {
  logger.info('Fetching transaction', { transactionRef });

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { transactionRef },
      include: {
        senderAccount: {
          include: { customer: true }
        },
        receiverAccount: {
          include: { customer: true }
        }
      }
    });

    if (!transaction) {
      logger.warn('Transaction not found', { transactionRef });
      return null;
    }

    return transaction;
  } catch (error) {
    logger.error('Failed to fetch transaction', { 
      error: error.message, 
      transactionRef 
    });
    throw error;
  }
};

const getAccountTransactions = async (accountNumber, page = 1, limit = 20) => {
  logger.info('Fetching transaction history', { accountNumber, page, limit });

  try {
    const account = await prisma.account.findUnique({
      where: { accountNumber }
    });

    if (!account) {
      throw new Error('Account not found');
    }

    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          OR: [
            { senderAccountId: account.id },
            { receiverAccountId: account.id }
          ]
        },
        include: {
          senderAccount: true,
          receiverAccount: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.transaction.count({
        where: {
          OR: [
            { senderAccountId: account.id },
            { receiverAccountId: account.id }
          ]
        }
      })
    ]);

    logger.info('Transaction history retrieved', { 
      accountNumber, 
      count: transactions.length,
      total 
    });

    return {
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  } catch (error) {
    logger.error('Failed to fetch transaction history', { 
      error: error.message, 
      accountNumber 
    });
    throw error;
  }
};

module.exports = {
  createTransaction,
  transferFunds,
  getTransactionByRef,
  getAccountTransactions,
  generateTransactionRef
};

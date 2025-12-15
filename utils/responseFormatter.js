const successResponse = (res, statusCode, message, data = null, meta = null) => {
  const response = {
    success: true,
    status: statusCode,
    message: message,
    timestamp: new Date().toISOString()
  };

  if (data !== null) {
    response.data = data;
  }

  if (meta !== null) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
};

const errorResponse = (res, statusCode, message, errors = null, errorCode = null) => {
  const response = {
    success: false,
    status: statusCode,
    message: message,
    timestamp: new Date().toISOString()
  };

  if (errorCode) {
    response.errorCode = errorCode;
  }

  if (errors !== null) {
    response.errors = errors;
  }

  return res.status(statusCode).json(response);
};

const formatBalance = (account) => {
  return {
    accountNumber: account.accountNumber,
    accountType: account.accountType,
    balance: {
      amount: parseFloat(account.balance),
      formatted: `${account.currency} ${parseFloat(account.balance).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
      currency: account.currency
    },
    accountStatus: account.isActive ? 'Active' : 'Inactive',
    lastUpdated: account.updatedAt
  };
};

const formatTransaction = (transaction) => {
  return {
    transactionReference: transaction.transactionRef,
    type: transaction.transactionType,
    amount: {
      value: parseFloat(transaction.amount),
      formatted: `${transaction.currency} ${parseFloat(transaction.amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
      currency: transaction.currency
    },
    description: transaction.description || 'N/A',
    status: transaction.status,
    senderAccount: transaction.senderAccount?.accountNumber || 'N/A',
    receiverAccount: transaction.receiverAccount?.accountNumber || 'N/A',
    createdAt: transaction.createdAt,
    completedAt: transaction.completedAt
  };
};

const formatCustomer = (customer) => {
  return {
    id: customer.id,
    fullName: `${customer.firstName} ${customer.lastName}`,
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    phone: customer.phone,
    idNumber: customer.idNumber,
    address: customer.address || 'N/A',
    accounts: customer.accounts?.map(acc => ({
      accountNumber: acc.accountNumber,
      accountType: acc.accountType,
      balance: `${acc.currency} ${parseFloat(acc.balance).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
      status: acc.isActive ? 'Active' : 'Inactive'
    })) || [],
    memberSince: customer.createdAt
  };
};

module.exports = {
  successResponse,
  errorResponse,
  formatBalance,
  formatTransaction,
  formatCustomer
};

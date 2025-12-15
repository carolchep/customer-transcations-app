const prisma = require('./prisma.service');
const { logger } = require('../utils/logger');

const generateAccountNumber = () => {
  const prefix = '01';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}${timestamp}${random}`;
};

const createCustomer = async (customerData) => {
  logger.info('Creating new customer', { email: customerData.email });

  try {
    const customer = await prisma.customer.create({
      data: {
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        email: customerData.email,
        phone: customerData.phone,
        idNumber: customerData.idNumber,
        address: customerData.address || null,
        accounts: {
          create: {
            accountNumber: generateAccountNumber(),
            accountType: 'SAVINGS',
            balance: 0,
            currency: 'KES',
            isActive: true
          }
        }
      },
      include: {
        accounts: true
      }
    });

    logger.info('Customer created successfully', { 
      customerId: customer.id, 
      email: customer.email,
      accountNumber: customer.accounts[0]?.accountNumber 
    });

    return customer;
  } catch (error) {
    logger.error('Failed to create customer', { 
      error: error.message, 
      email: customerData.email 
    });
    throw error;
  }
};

const getCustomerById = async (customerId) => {
  logger.info('Fetching customer by ID', { customerId });

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
      include: {
        accounts: true
      }
    });

    if (!customer) {
      logger.warn('Customer not found', { customerId });
      return null;
    }

    logger.info('Customer retrieved successfully', { customerId });
    return customer;
  } catch (error) {
    logger.error('Failed to fetch customer', { 
      error: error.message, 
      customerId 
    });
    throw error;
  }
};

const getCustomerByEmail = async (email) => {
  logger.info('Fetching customer by email', { email });

  try {
    const customer = await prisma.customer.findUnique({
      where: { email },
      include: {
        accounts: true
      }
    });

    return customer;
  } catch (error) {
    logger.error('Failed to fetch customer by email', { 
      error: error.message, 
      email 
    });
    throw error;
  }
};

const getAllCustomers = async (page = 1, limit = 10) => {
  logger.info('Fetching all customers', { page, limit });

  try {
    const skip = (page - 1) * limit;

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        skip,
        take: limit,
        include: {
          accounts: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.customer.count()
    ]);

    logger.info('Customers retrieved successfully', { 
      count: customers.length, 
      total 
    });

    return {
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  } catch (error) {
    logger.error('Failed to fetch customers', { error: error.message });
    throw error;
  }
};

const updateCustomer = async (customerId, updateData) => {
  logger.info('Updating customer', { customerId });

  try {
    const customer = await prisma.customer.update({
      where: { id: parseInt(customerId) },
      data: updateData,
      include: {
        accounts: true
      }
    });

    logger.info('Customer updated successfully', { customerId });
    return customer;
  } catch (error) {
    logger.error('Failed to update customer', { 
      error: error.message, 
      customerId 
    });
    throw error;
  }
};

module.exports = {
  createCustomer,
  getCustomerById,
  getCustomerByEmail,
  getAllCustomers,
  updateCustomer,
  generateAccountNumber
};

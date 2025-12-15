# Co-op Bank Customer Transaction API

A RESTful API for managing customer accounts, transactions, and funds transfers built with Node.js, Express, Prisma, and MySQL.

## Features

- Customer registration with automatic account creation
- Account management (create, view balance, view details)
- Transaction processing (deposits, withdrawals)
- Funds transfer between accounts with ACID compliance
- Input validation using Joi
- Structured logging with Winston
- User-friendly JSON responses

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: MySQL
- **Validation**: Joi
- **Logging**: Winston

## Project Structure

```
coop-bank-interview/
├── app.js                    # Application entry point
├── prisma/
│   └── schema.prisma         # Database schema
├── controllers/
│   ├── customer.controller.js
│   ├── account.controller.js
│   └── transaction.controller.js
├── services/
│   ├── prisma.service.js
│   ├── customer.service.js
│   ├── account.service.js
│   └── transaction.service.js
├── routes/
│   ├── index.js
│   ├── customer.routes.js
│   ├── account.routes.js
│   └── transaction.routes.js
├── middleware/
│   └── validation.js
├── utils/
│   ├── logger.js
│   └── responseFormatter.js
└── logs/
    ├── app.log
    └── error.log
```

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd coop-bank-interview
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your MySQL connection:
```
DATABASE_URL="mysql://username:password@localhost:3306/coop_bank_db"
PORT=3000
NODE_ENV=development
```

4. Create database tables:
```bash
npm run db:push
```

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

### Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/customers` | Register new customer |
| GET | `/api/customers` | List all customers |
| GET | `/api/customers/:id` | Get customer by ID |
| PUT | `/api/customers/:id` | Update customer |

### Accounts

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/accounts` | Create new account |
| GET | `/api/accounts/:accountNumber` | Get account details |
| GET | `/api/accounts/:accountNumber/balance` | Get account balance |
| GET | `/api/accounts/customer/:customerId` | Get customer accounts |

### Transactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/transactions` | Create deposit/withdrawal |
| POST | `/api/transactions/transfer` | Transfer funds |
| GET | `/api/transactions/:transactionRef` | Get transaction details |
| GET | `/api/transactions/account/:accountNumber` | Get transaction history |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | API health status |

## Request/Response Examples

### Register Customer

**Request:**
```http
POST /api/customers
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Wanjiku",
  "email": "jane@example.com",
  "phone": "0722123456",
  "idNumber": "28456123",
  "address": "Nairobi, Kenya"
}
```

**Response:**
```json
{
  "success": true,
  "status": 201,
  "message": "Customer registered successfully! Your account has been created.",
  "data": {
    "id": 1,
    "fullName": "Jane Wanjiku",
    "email": "jane@example.com",
    "accounts": [
      {
        "accountNumber": "0117343952123",
        "accountType": "SAVINGS",
        "balance": "KES 0.00",
        "status": "Active"
      }
    ]
  },
  "timestamp": "2025-12-15T08:00:00.000Z"
}
```

### Make Deposit

**Request:**
```http
POST /api/transactions
Content-Type: application/json

{
  "accountNumber": "0117343952123",
  "transactionType": "DEPOSIT",
  "amount": 50000,
  "description": "Initial deposit"
}
```

**Response:**
```json
{
  "success": true,
  "status": 201,
  "message": "DEPOSIT of KES 50,000.00 completed successfully",
  "data": {
    "transaction": {
      "transactionReference": "TXNM5ABC1234",
      "type": "DEPOSIT",
      "amount": {
        "value": 50000,
        "formatted": "KES 50,000.00",
        "currency": "KES"
      },
      "status": "COMPLETED"
    },
    "accountSummary": {
      "previousBalance": "KES 0.00",
      "newBalance": "KES 50,000.00"
    }
  }
}
```

### Transfer Funds

**Request:**
```http
POST /api/transactions/transfer
Content-Type: application/json

{
  "senderAccountNumber": "0117343952123",
  "receiverAccountNumber": "0117343952456",
  "amount": 10000,
  "description": "Payment for services"
}
```

**Response:**
```json
{
  "success": true,
  "status": 201,
  "message": "Transfer of KES 10,000.00 to Peter Ochieng completed successfully",
  "data": {
    "transaction": {
      "transactionReference": "TXNM5DEF5678",
      "type": "TRANSFER",
      "status": "COMPLETED"
    },
    "transferDetails": {
      "sender": {
        "accountNumber": "0117343952123",
        "name": "Jane Wanjiku",
        "previousBalance": "KES 50,000.00",
        "newBalance": "KES 40,000.00"
      },
      "receiver": {
        "accountNumber": "0117343952456",
        "name": "Peter Ochieng"
      }
    }
  }
}
```

### Get Balance

**Request:**
```http
GET /api/accounts/0117343952123/balance
```

**Response:**
```json
{
  "success": true,
  "status": 200,
  "message": "Balance retrieved successfully",
  "data": {
    "accountNumber": "0117343952123",
    "accountType": "SAVINGS",
    "balance": {
      "amount": 40000,
      "formatted": "KES 40,000.00",
      "currency": "KES"
    },
    "accountStatus": "Active",
    "customerName": "Jane Wanjiku"
  }
}
```

## Validation Rules

### Customer Registration
- `firstName`: Required, 2-100 characters
- `lastName`: Required, 2-100 characters
- `email`: Required, valid email format
- `phone`: Required, valid Kenyan phone (0712345678 or +254712345678)
- `idNumber`: Required, 6-50 characters

### Transactions
- `amount`: Required, positive number
- `transactionType`: DEPOSIT or WITHDRAWAL
- Transfer limit: KES 1,000,000 per transaction

## ACID Compliance

All transactions use Prisma's `$transaction()` for atomicity:

- **Atomicity**: All operations succeed or fail together
- **Consistency**: Business rules validated before changes
- **Isolation**: Concurrent transactions don't interfere
- **Durability**: Committed changes are permanent

## Error Handling

All errors return consistent JSON:

```json
{
  "success": false,
  "status": 400,
  "message": "Human-readable error message",
  "errorCode": "INSUFFICIENT_FUNDS",
  "timestamp": "2025-12-15T08:00:00.000Z"
}
```

## Database Commands

```bash
npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema to database
npm run db:migrate    # Run migrations
npm run db:studio     # Open Prisma Studio
```

## License

ISC


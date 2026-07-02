# InventoryPro - MERN Stack Inventory Management System

A complete, full-stack Inventory Management System built with the MERN stack (MongoDB, Express.js, React, Node.js).

## Features

### Authentication
- User registration and login with JWT authentication
- Password hashing with bcryptjs
- Protected routes and API endpoints

### Dashboard
- Real-time inventory statistics
- Stock trend charts (7-day view)
- Products by category distribution
- Recent transactions list
- Low stock alerts

### Product Management
- Add, edit, delete products
- SKU tracking
- Category and supplier assignment
- Price and quantity management
- Low stock threshold alerts

### Category Management
- Create and manage product categories
- Product count per category

### Supplier Management
- Supplier contact information
- Product count per supplier

### Inventory Tracking
- Real-time stock level monitoring
- Visual stock indicators
- Filter by stock status (All, Low, Out of Stock)
- Transaction history per product

### Stock In / Stock Out
- Record incoming inventory
- Record outgoing inventory
- Quick stock buttons for rapid updates
- Transaction reasons and references

### Reports
- Time-based filtering (7, 30, 90 days)
- Stock movement trend charts
- Value by category breakdown
- Top products by movement
- CSV export functionality

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for fast development
- Tailwind CSS for styling
- Recharts for data visualization
- React Router for navigation
- Lucide React for icons

### Backend
- Node.js with Express.js
- MongoDB with Mongoose ODM
- JWT for authentication
- bcryptjs for password hashing
- express-validator for validation

## Project Structure

```
project/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Category.js
│   │   ├── Supplier.js
│   │   └── StockTransaction.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── categories.js
│   │   ├── suppliers.js
│   │   ├── transactions.js
│   │   └── dashboard.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   ├── package.json
│   └── .env
├── src/
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Select.tsx
│   │   ├── Sidebar.tsx
│   │   ├── StatCard.tsx
│   │   ├── Table.tsx
│   │   └── Layout.tsx
│   ├── pages/
│   │   ├── Auth.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Products.tsx
│   │   ├── Categories.tsx
│   │   ├── Suppliers.tsx
│   │   ├── Inventory.tsx
│   │   ├── StockIn.tsx
│   │   ├── StockOut.tsx
│   │   └── Reports.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── lib/
│   │   └── api.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB Atlas account (or local MongoDB)
- Git

### Step 1: Clone the Repository
```bash
git clone <your-repo-url>
cd inventory-management
```

### Step 2: Configure MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account or sign in
3. Create a new cluster (free tier is fine)
4. Create a database user:
   - Go to Database Access
   - Click "Add New Database User"
   - Create username and password (save these!)
5. Whitelist your IP:
   - Go to Network Access
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (for development)
6. Get your connection string:
   - Go to your cluster and click "Connect"
   - Choose "Connect your application"
   - Copy the connection string

### Step 3: Configure Backend

1. Navigate to backend folder:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file in the backend folder:
```env
# MongoDB Connection String
# Replace <username> and <password> with your MongoDB Atlas credentials
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/inventory?retryWrites=true&w=majority

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-change-this

# Server Port
PORT=5000

# Environment
NODE_ENV=development
```

4. Start the backend server:
```bash
npm run dev
```

The server will run on http://localhost:5000

### Step 4: Configure Frontend

1. Open a new terminal and go to project root:
```bash
cd ..
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The app will run on http://localhost:5173

### Step 5: Access the Application

1. Open your browser and go to http://localhost:5173
2. Click "Sign Up" to create an account
3. Log in with your credentials
4. Start adding products, categories, and suppliers!

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Categories
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `POST /api/suppliers` - Create supplier
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Delete supplier

### Transactions
- `GET /api/transactions` - Get all transactions
- `GET /api/transactions/product/:id` - Get product transactions
- `POST /api/transactions` - Create transaction

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/reports` - Get reports data

## Database Schema

### User
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  createdAt: Date
}
```

### Product
```javascript
{
  name: String,
  sku: String (unique per user),
  category: ObjectId (ref: Category),
  supplier: ObjectId (ref: Supplier),
  price: Number,
  quantity: Number,
  lowStockThreshold: Number,
  description: String,
  user: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Category
```javascript
{
  name: String,
  description: String,
  user: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Supplier
```javascript
{
  name: String,
  contactPerson: String,
  email: String,
  phone: String,
  address: String,
  user: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### StockTransaction
```javascript
{
  product: ObjectId (ref: Product),
  type: String ('in' or 'out'),
  quantity: Number,
  reason: String,
  reference: String,
  user: ObjectId (ref: User),
  createdAt: Date
}
```

## Screenshots

The application features:
- Beautiful gradient backgrounds and glass morphism effects
- Smooth animations and transitions
- Responsive design for all screen sizes
- Interactive charts and visualizations
- Real-time stock indicators
- Low stock alerts

## License

MIT License

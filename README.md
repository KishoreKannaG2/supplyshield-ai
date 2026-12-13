# SupplyShield AI

AI-Powered Supply Chain Risk Prediction and Intelligent Inventory Management System

## Overview

SupplyShield AI is a complete full-stack application designed to help businesses prevent inventory shortages, anticipate supplier delays, optimize reorder decisions, and maintain efficient inventory levels through predictive analytics and machine learning.

## Features

- **Authentication**: JWT-based login/registration with demo account
- **Dashboard**: Interactive KPI cards and charts for supply chain overview
- **Inventory Management**: Complete CRUD operations with risk filtering
- **Demand Forecasting**: ARIMA and Exponential Smoothing models with confidence intervals
- **Risk Assessment**: Calculate stockout risk and categorize severity (Critical/High/Medium/Low)
- **Reorder Recommendations**: Smart ordering with configurable planning horizon
- **Supplier Management**: Track supplier performance and reliability
- **Alternative Suppliers**: Find alternatives when primary supplier is unreliable
- **Purchase Order Management**: Full lifecycle from draft to delivered
- **Alert System**: Automatic notifications for critical events

## Technology Stack

- **Frontend**: React.js, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React
- **Backend**: Python, FastAPI, SQLAlchemy, Pydantic
- **Database**: SQLite (PostgreSQL compatible)
- **Machine Learning**: Pandas, NumPy, Scikit-learn, Statsmodels, ARIMA

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- npm or yarn

### Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Set up environment variables
cp ../.env.example .env
# Edit .env with your settings

# Initialize database and generate demo data
python init_db.py

# Start backend server
uvicorn app.main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`
API documentation at `http://localhost:8000/docs`

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Using Docker

```bash
# Build and start all services
docker-compose up --build

# Or run in background
docker-compose up -d --build
```

## Demo Account

- **Email**: demo@supplyshield.com
- **Password**: password123

## Project Structure

```
supply-chain/
├── frontend/                 # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # React contexts (Auth)
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── types/           # TypeScript types
│   │   ├── App.tsx          # Main app with routing
│   │   └── main.tsx         # Entry point
│   ├── public/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
├── backend/                  # Python + FastAPI
│   ├── app/
│   │   ├── main.py          # FastAPI app
│   │   ├── database.py      # SQLAlchemy models
│   │   ├── api.py           # API routes
│   │   ├── auth.py          # Authentication
│   │   └── ml/              # Machine learning modules
│   │       ├── forecasting.py
│   │       ├── risk_prediction.py
│   │       └── reorder_engine.py
│   ├── init_db.py           # Database initialization
│   ├── requirements.txt
│   └── scripts/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .gitignore
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - List products (with filters)
- `POST /api/products` - Create product
- `GET /api/products/{id}` - Get product
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product
- `GET /api/products/{id}/demand-history` - Get demand history
- `GET /api/products/{id}/movements` - Get stock movements

### Suppliers
- `GET /api/suppliers` - List suppliers
- `POST /api/suppliers` - Create supplier
- `GET /api/suppliers/{id}` - Get supplier
- `PUT /api/suppliers/{id}` - Update supplier
- `DELETE /api/suppliers/{id}` - Delete supplier

### Forecasting
- `POST /api/forecast` - Generate demand forecast

### Risk Assessment
- `GET /api/risk-assessments` - Get all risk assessments
- `POST /api/risk-assessment/{product_id}` - Assess specific product

### Reorder Recommendations
- `GET /api/reorder-recommendations` - Get reorder recommendations

### Purchase Orders
- `GET /api/purchase-orders` - List purchase orders
- `POST /api/purchase-orders` - Create purchase order
- `GET /api/purchase-orders/{id}` - Get purchase order
- `PUT /api/purchase-orders/{id}` - Update purchase order
- `POST /api/purchase-orders/{id}/receive` - Receive order

### Alerts
- `GET /api/alerts` - List alerts
- `PUT /api/alerts/{id}/read` - Mark alert as read
- `PUT /api/alerts/{id}/resolve` - Resolve alert

### Dashboard
- `GET /api/dashboard/kpis` - Get KPI cards
- `GET /api/dashboard/inventory-trend` - Inventory trend
- `GET /api/dashboard/risk-distribution` - Risk distribution
- `GET /api/dashboard/supplier-performance` - Supplier performance
- `GET /api/dashboard/demand-trend` - Demand trend
- `GET /api/dashboard/critical-alerts` - Critical alerts

## Machine Learning

### Demand Forecasting
Two models are implemented:
1. **ARIMA** - AutoRegressive Integrated Moving Average
2. **Exponential Smoothing** - Holt-Winters method

Features:
- Chronological train/test split (no data leakage)
- Model comparison using MAE and RMSE
- Automatic best model selection
- Confidence intervals for forecasts
- Graceful handling of insufficient data

### Risk Assessment
Calculates:
- Average Daily Usage = Total Demand / Number of Days
- Reorder Point = (Average Daily Usage × Lead Time) + Safety Stock
- Days Until Stockout = Current Stock / Forecasted Average Daily Demand

Risk Categories:
- **CRITICAL**: Expected stockout before replenishment arrives
- **HIGH**: Dangerously close to reorder threshold
- **MEDIUM**: Requires monitoring
- **LOW**: Currently healthy

### Reorder Engine
Recommended Order Quantity considers:
- Forecasted demand during planning horizon
- Existing inventory
- Incoming purchase orders
- Safety stock buffer

## Development

### Running Tests

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

### Code Style

```bash
# Backend formatting
cd backend
black app/
isort app/

# Frontend formatting
cd frontend
npm run format
```

## Deployment

### Production Considerations

1. **Security**: Change `JWT_SECRET_KEY` in production
2. **Database**: Use PostgreSQL for production (`DATABASE_URL=postgresql://...`)
3. **HTTPS**: Configure SSL/TLS certificates
4. **CORS**: Update allowed origins in `main.py`
5. **Environment**: Set `DEBUG=false`

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | Database connection string | `sqlite:///./supplyshield.db` |
| `JWT_SECRET_KEY` | Secret key for JWT tokens | Required |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `APP_HOST` | Server host | `0.0.0.0` |
| `APP_PORT` | Server port | `8000` |
| `DEBUG` | Debug mode | `true` |

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

For issues and feature requests, please create a GitHub issue.
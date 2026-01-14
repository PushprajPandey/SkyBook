# ✈️ SkyBook - Flight Booking System

A modern flight booking platform with dynamic pricing, wallet management, and instant PDF tickets.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB 6+

### Installation

```bash
# Backend
cd backend
npm install
npm run seed        # Seed database
npm run dev         # Start server (port 5000)

# Frontend
cd frontend
npm install
npm run dev         # Start app (port 5173)
```

Visit: http://localhost:5173

## ✨ Features

- 🔍 **Flight Search** - Browse available flights with filters
- 💰 **Dynamic Pricing** - Surge pricing based on demand
- 👛 **Wallet System** - ₹50,000 starting balance
- 📄 **PDF Tickets** - Instant ticket generation
- 📊 **Booking History** - Track all bookings
- ⏱️ **Price Countdown** - Real-time surge timer
- 📱 **Responsive Design** - Works on all devices

## 🏗️ Tech Stack

**Backend**: Node.js, Express, MongoDB  
**Frontend**: React, TypeScript, Vite, TailwindCSS  
**Testing**: Jest, Vitest, Fast-check (156 tests)

## 📡 API Endpoints

```bash
GET    /api/flights              # Get flights
POST   /api/bookings             # Create booking
GET    /api/bookings             # Booking history
GET    /api/bookings/:id/ticket  # Download PDF
GET    /api/wallet               # Wallet balance
GET    /api/health               # Health check
```

## 🧪 Testing

```bash
# Backend (139 tests)
cd backend && npm test

# Frontend (17 tests)
cd frontend && npm test
```



### Environment Variables

**Backend**:

```env
MONGODB_URI=mongodb://localhost:27017/skybook
NODE_ENV=development
PORT=5000
```

**Frontend**:

```env
VITE_API_URL=http://localhost:5000/api
```



## 🐛 Troubleshooting

| Issue                     | Solution                        |
| ------------------------- | ------------------------------- |
| MongoDB connection failed | Check MongoDB is running        |
| CORS error                | Backend CORS already configured |
| Port in use               | Change PORT in .env             |
| Build errors              | Run `npm install`               |

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Run tests
4. Submit pull request

## 📄 License

MIT License - see LICENSE file

---

**Built with ❤️ using modern web technologies**

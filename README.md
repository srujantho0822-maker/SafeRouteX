# SafeRouteX - AI-Powered Route Planning & Safety System

<div align="center">
  <h3>🛡️ Intelligent Route Planning with Real-Time Safety Analysis</h3>
  <p>Smart navigation system that combines AI-powered vehicle suggestions, real-time safety scoring, and emergency SOS alerts</p>
</div>

## 🌟 Features

### Core Features
- **🧠 Smart Vehicle Suggestion Algorithm** - AI-powered vehicle recommendations based on route analysis, weather, traffic, and user preferences
- **🗺️ Safety-Optimized Routing** - Route planning with real-time risk assessment and obstacle avoidance
- **📊 Live Safety Scoring** - Dynamic safety analysis based on incident data, weather conditions, and traffic patterns
- **🆘 Emergency SOS System** - Automated email and SMS alerts with real-time location tracking
- **🚗 Driver Management** - Driver verification, location tracking, and availability management
- **📱 Incident Reporting** - User-reported hazards with real-time validation
- **🎯 Multi-Factor Analysis** - Distance, weather, traffic, safety, cost, comfort, and availability considerations

### AI & Machine Learning
- **Predictive Analytics** - Historical incident data analysis for risk prediction
- **Route Optimization** - AI-powered route balancing for safety and efficiency
- **Vehicle Recommendation Engine** - Multi-factor scoring algorithm for optimal transport selection
- **Real-Time Data Processing** - Live obstacle data integration with CSV and JSON datasets

### Safety Features
- **🚨 SOS Alerts** - Automatic emergency notifications via email and SMS (Twilio)
- **📍 Real-Time Location Tracking** - GPS-based location monitoring
- **⚠️ Hazard Detection** - Live obstacle data from multiple sources
- **🛡️ Safety Hub Network** - Verified NGOs and emergency services
- **📊 Risk Assessment** - Comprehensive safety scoring for routes and locations

## 🛠️ Tech Stack

### Frontend
- **React 19** - Modern UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **TailwindCSS** - Utility-first CSS framework
- **Leaflet** - Interactive maps
- **Recharts** - Data visualization
- **Lucide React** - Icon library
- **Motion** - Smooth animations

### Backend
- **Node.js** - Server runtime
- **Express** - Web framework
- **SQLite** - Embedded database
- **Better-SQLite3** - High-performance SQLite driver
- **TypeScript** - Type-safe backend

### APIs & Services
- **Google Maps API** - Routing and traffic data
- **OpenWeatherMap API** - Weather information
- **Twilio API** - SMS notifications
- **Nodemailer** - Email notifications
- **Google Generative AI** - AI capabilities
- **OSRM** - Open Source Routing Machine

### Key Libraries
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **node-cron** - Scheduled tasks
- **node-geocoder** - Geocoding
- **rss-parser** - RSS feed parsing
- **axios** - HTTP client

## 📦 Installation

### Prerequisites
- Node.js 20+ 
- npm or yarn

### Setup Instructions

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/saferoutex.git
cd saferoutex
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` and add your API keys:
```env
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Twilio Configuration
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# Google Maps API
GOOGLE_MAPS_API_KEY=your-google-maps-key

# OpenWeatherMap API
OPENWEATHER_API_KEY=your-weather-api-key

# JWT Secret
JWT_SECRET=your-jwt-secret
```

4. **Start the development server**
```bash
npm run dev
```

The application will be available at `http://localhost:3006`

## 🚀 Usage

### Planning a Safe Route
1. Enter your starting location and destination
2. View AI-powered vehicle suggestions
3. Check safety scores and risk factors
4. Select optimal route based on recommendations
5. Monitor real-time safety during travel

### Emergency SOS
1. Click the SOS button in emergency situations
2. Automatic alerts sent to emergency contacts
3. Real-time location sharing
4. Driver and safety hub notifications

### Driver Operations
1. Register as a driver with vehicle details
2. Get verified by agents
3. Go online to receive trip requests
4. Accept/reject trips based on preferences
5. Update location in real-time

## 📡 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Vehicle Suggestions
- `GET /api/vehicle-suggestion` - Smart vehicle recommendations
  - Parameters: startLat, startLng, endLat, endLng, distance, riskScore
  - Returns: Ranked vehicle suggestions with reasoning

### Safety & Incidents
- `GET /api/incidents` - Get all incidents
- `POST /api/incidents` - Report new incident
- `GET /api/safety-score` - Get safety score for location
- `GET /api/live-obstacles` - Get live obstacle data

### Trips & Drivers
- `POST /api/trips` - Create new trip
- `GET /api/trips` - Get user trips
- `PATCH /api/trips/:id/respond` - Respond to trip offer
- `GET /api/drivers` - Get available drivers
- `PATCH /api/drivers/status` - Update driver online status
- `PATCH /api/drivers/location` - Update driver location

### Emergency
- `POST /api/sos` - Trigger emergency SOS alert

### Data Sources
- `GET /api/csv-incidents` - CSV incident data
- `GET /api/hubs` - Get safety hubs

## 🧠 Smart Vehicle Algorithm

The vehicle suggestion system uses a multi-factor scoring algorithm:

### Factors Considered
- **Distance Analysis** (15% weight) - Route length optimization
- **Weather Conditions** (20% weight) - Weather-based recommendations
- **Traffic Analysis** (15% weight) - Traffic density considerations
- **Safety Scoring** (20% weight) - Vehicle safety ratings
- **Cost Optimization** (15% weight) - Price efficiency
- **Comfort Level** (10% weight) - Ride comfort
- **Availability** (5% weight) - Driver availability

### Vehicle Types
- **Motorcycle** - ₹8/km, Best for short distances and heavy traffic
- **Auto** - ₹10/km, Balanced option for medium distances
- **Car** - ₹12/km, Comfortable for longer routes
- **Taxi** - ₹15/km, Professional service with good availability
- **SUV** - ₹18/km, Maximum safety and comfort

### User Preferences
- Safety prioritization (35% safety weight)
- Comfort prioritization (25% comfort weight)
- Budget constraints
- Preferred vehicle type selection

## 🗄️ Database Schema

### Tables
- **users** - User accounts and profiles
- **drivers** - Driver information and verification
- **trips** - Trip records and tracking
- **incidents** - Incident reports and validation
- **hubs** - Safety hubs and emergency services
- **sos_alerts** - Emergency alert logs
- **audits** - System audit trail
- **booking_requests** - Trip booking management
- **live_obstacles** - Real-time obstacle data

## 🔧 Configuration

### Environment Variables
- `EMAIL_USER` / `EMAIL_PASS` - Email service credentials
- `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` - SMS service credentials
- `TWILIO_PHONE_NUMBER` - Twilio phone number
- `GOOGLE_MAPS_API_KEY` - Maps and routing API
- `OPENWEATHER_API_KEY` - Weather data API
- `JWT_SECRET` - Authentication secret

### Server Configuration
- Default port: 3006
- Database: SQLite (database.sqlite)
- Trip monitoring: Every 2 minutes
- Background tasks: Cron jobs for data refresh

## 📁 Project Structure

```
saferoutex/
├── src/
│   ├── components/       # React components
│   ├── services/         # Business logic services
│   ├── lib/             # API clients
│   ├── utils/           # Utility functions
│   └── types.ts         # TypeScript types
├── server/
│   ├── db.ts           # Database configuration
│   └── sos.ts          # SOS alert system
├── public/             # Static assets
├── server.ts           # Main server file
├── package.json        # Dependencies
├── requirements.txt    # Dependency list
├── tsconfig.json       # TypeScript config
├── vite.config.ts      # Vite configuration
└── .gitignore         # Git ignore rules
```

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Google Maps API for routing and traffic data
- OpenWeatherMap for weather information
- Twilio for SMS services
- OSRM for open-source routing
- Leaflet for interactive maps
- React community for amazing libraries

## 📞 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

**SafeRouteX** - Making Every Journey Safer with AI 🛡️

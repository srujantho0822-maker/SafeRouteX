import Database from "better-sqlite3";
import path from "path";
import bcrypt from "bcryptjs";

const dbPath = process.env.SQLITE_DB_PATH ? path.resolve(process.cwd(), process.env.SQLITE_DB_PATH) : path.join(process.cwd(), "database.sqlite");
const db = new Database(dbPath);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE COLLATE NOCASE,
    password TEXT,
    role TEXT DEFAULT 'user',
    displayName TEXT,
    photoURL TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS incidents (
    id TEXT PRIMARY KEY,
    type TEXT,
    lat REAL,
    lon REAL,
    severity INTEGER,
    timestamp DATETIME,
    city TEXT,
    verified BOOLEAN DEFAULT 0,
    title TEXT,
    text TEXT,
    link TEXT,
    source TEXT,
    reporter_id TEXT,
    FOREIGN KEY(reporter_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS hubs (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT,
    address TEXT,
    phone TEXT,
    lat REAL,
    lon REAL
  );

  CREATE TABLE IF NOT EXISTS sos_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT,
    user_email TEXT,
    location_lat REAL,
    location_lng REAL,
    emergency_contacts TEXT,
    email_sent BOOLEAN DEFAULT 0,
    sms_sent BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    driver_id TEXT,
    start_lat REAL,
    start_lon REAL,
    end_lat REAL,
    end_lon REAL,
    current_lat REAL,
    current_lon REAL,
    driver_lat REAL,
    driver_lon REAL,
    status TEXT,
    route_json TEXT,
    price REAL,
    tier TEXT,
    distance REAL,
    start_location TEXT,
    end_location TEXT,
    start_lng REAL,
    end_lng REAL,
    expected_arrival_time DATETIME,
    actual_arrival_time DATETIME,
    sos_contacts TEXT,
    last_known_location TEXT,
    last_location_update DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(driver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS drivers (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE,
    license_number TEXT,
    is_verified BOOLEAN DEFAULT 0,
    is_online BOOLEAN DEFAULT 0,
    current_lat REAL,
    current_lon REAL,
    data_json TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS audits (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    action TEXT,
    target_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS booking_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    driver_id TEXT,
    pickup_lat REAL,
    pickup_lon REAL,
    pickup_address TEXT,
    dropoff_lat REAL,
    dropoff_lon REAL,
    dropoff_address TEXT,
    requested_vehicle_type TEXT,
    estimated_price REAL,
    distance_km REAL,
    tier TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(driver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS live_obstacles (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  severity INTEGER DEFAULT 1,
  description TEXT,
  address TEXT,
  status TEXT DEFAULT 'active',
  source TEXT DEFAULT 'user_report',
  route_segment TEXT,   -- ✅ ADD THIS
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME,
  reporter_id TEXT,
  live_data BOOLEAN DEFAULT 0
);

`);

// Add missing columns to existing trips table for safety monitoring
try {
  const tripsCols = db.prepare("PRAGMA table_info(trips)").all().map((c: any) => c.name);
  
  if (!tripsCols.includes('start_location')) {
    console.log("Adding start_location to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN start_location TEXT").run();
  }
  if (!tripsCols.includes('end_location')) {
    console.log("Adding end_location to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN end_location TEXT").run();
  }
  if (!tripsCols.includes('start_lng')) {
    console.log("Adding start_lng to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN start_lng REAL").run();
  }
  if (!tripsCols.includes('end_lng')) {
    console.log("Adding end_lng to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN end_lng REAL").run();
  }
  if (!tripsCols.includes('expected_arrival_time')) {
    console.log("Adding expected_arrival_time to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN expected_arrival_time DATETIME").run();
  }
  if (!tripsCols.includes('actual_arrival_time')) {
    console.log("Adding actual_arrival_time to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN actual_arrival_time DATETIME").run();
  }
  if (!tripsCols.includes('sos_contacts')) {
    console.log("Adding sos_contacts to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN sos_contacts TEXT").run();
  }
  if (!tripsCols.includes('last_known_location')) {
    console.log("Adding last_known_location to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN last_known_location TEXT").run();
  }
  if (!tripsCols.includes('last_location_update')) {
    console.log("Adding last_location_update to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN last_location_update DATETIME").run();
  }
  if (!tripsCols.includes('updated_at')) {
    console.log("Adding updated_at to trips...");
    db.prepare("ALTER TABLE trips ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP").run();
  }
  
  console.log("Database schema migration completed");
} catch (e: any) {
  console.error("Migration failed:", e.message);
}

try {
  const bookingCols = db.prepare("PRAGMA table_info(booking_requests)").all().map((c: any) => c.name);
  if (!bookingCols.includes('requested_vehicle_type')) {
    console.log("Adding requested_vehicle_type to booking_requests...");
    db.prepare("ALTER TABLE booking_requests ADD COLUMN requested_vehicle_type TEXT").run();
  }
  if (!bookingCols.includes('estimated_price')) {
    console.log("Adding estimated_price to booking_requests...");
    db.prepare("ALTER TABLE booking_requests ADD COLUMN estimated_price REAL").run();
  }
  if (!bookingCols.includes('distance_km')) {
    console.log("Adding distance_km to booking_requests...");
    db.prepare("ALTER TABLE booking_requests ADD COLUMN distance_km REAL").run();
  }
  if (!bookingCols.includes('tier')) {
    console.log("Adding tier to booking_requests...");
    db.prepare("ALTER TABLE booking_requests ADD COLUMN tier TEXT").run();
  }
} catch (e: any) {
  console.error("Booking request migration failed:", e.message);
}

console.log("🛡️ Safety trip monitoring system initialized");
console.log("📍 Using Google Maps API for traffic, incidents, and construction data");
console.log("🌤️ Using OpenWeatherMap API for weather-related obstacles");
console.log("🚗 Obstacles will be fetched based on actual route coordinates");
console.log("🆘 SOS alerts will be sent if trips don't complete on time");

export default db;

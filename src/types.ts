export enum UserRole {
  USER = 'user',
  DRIVER = 'driver',
  AGENT = 'agent'
}

export interface UserProfile {
  uid: string;
  email: string;
  name?: string;
  emergencyEmails: string[];
  role: UserRole;
  isVerified?: boolean;
  createdAt: any;
}

export interface DriverProfile {
  userId: string;
  name: string;
  mobile: string;
  nameplate: string;
  isVerified: boolean;
  isOnline: boolean;
  createdAt: any;
}

export interface Incident {
  id?: string;
  type: 'pothole' | 'crime' | 'lighting' | 'hazard' | 'water-logging' | 'accident';
  location: { lat: number; lng: number };
  description?: string;
  isVerified: boolean;
  reporterId: string;
  createdAt: any;
}

export interface SafetyHub {
  id?: string;
  type: 'police' | 'ngo';
  name: string;
  location: { lat: number; lng: number };
  phoneNumber: string;
  city: string;
}

export interface CrimePoint {
  id: string;
  type: string;
  location: { lat: number; lng: number };
  intensity: number;
}

export interface SafetyAudit {
  id?: string;
  location: { lat: number; lng: number };
  userId: string;
  ratings: {
    lighting: number;
    visibility: number;
    crowd: number;
    openness: number;
  };
  createdAt: any;
}

export interface RouteSafetyInfo {
  score: number;
  density: number;
  condition: string;
  lighting: string;
  hubsNear: number;
}

export interface Trip {
  id?: string;
  userId: string;
  driverId?: string;
  userName?: string;
  driverName?: string;
  driverMobile?: string;
  status: 'pending' | 'offered' | 'accepted' | 'active' | 'finished' | 'sos' | 'cancelled' | 'declined';
  tier?: 'economy' | 'premium' | 'secure';
  price?: number;
  distance?: number;
  startAt: any;
  endAt?: any;
  route?: { lat: number; lng: number }[];
  hazardsAvoided?: number;
  safetyScore?: number;
  safetyDetails?: RouteSafetyInfo[]; // Multi-point safety analysis
  shareToken: string;
  currentLocation?: { lat: number; lng: number };
  start_lat?: number;
  start_lon?: number;
  end_lat?: number;
  end_lon?: number;
  current_lat?: number;
  current_lon?: number;
  driver_lat?: number;
  driver_lon?: number;
  emergencyContacts?: string[];
  estimatedArrival?: any;
}

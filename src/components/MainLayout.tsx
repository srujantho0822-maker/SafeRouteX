import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuth } from '../App';
import MapComponent from './MapComponent';
import IncidentChart from './IncidentChart';
import LiveObstacles from './LiveObstacles';
import { api } from '../lib/api';
import { Incident, Trip, UserRole, DriverProfile, SafetyHub, SafetyAudit, RouteSafetyInfo } from '../types';
import { SAFETY_DATA, INITIAL_INCIDENTS, HISTORICAL_CRIMES } from '../data';
import { processPuneIncidentData, getObstacleStatistics } from '../utils/dataProcessor';
import { 
  Bell, 
  Navigation, 
  ShieldAlert, 
  User as UserIcon, 
  Plus, 
  LogOut, 
  Settings, 
  Download,
  AlertCircle,
  Map as MapIcon,
  MapPin,
  CheckCircle,
  Zap,
  Menu,
  X,
  PhoneCall,
  Shield,
  Car,
  AlertTriangle,
  Siren,
  User,
  Star,
  Eye,
  Clock,
  Share2,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const MAJOR_CITIES = [
  { name: 'Kolhapur', lat: 16.7050, lng: 74.2433 },
  { name: 'Sangli', lat: 16.8524, lng: 74.5815 },
  { name: 'Satara', lat: 17.6805, lng: 73.9915 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 }
];

type VehicleType = 'bike' | 'scooty' | 'bus' | 'taxi';

const normalizeVehicleType = (value?: string): VehicleType => {
  const normalized = (value || '').toLowerCase().replace(/[\s_-]/g, '');
  if (['bike', 'motorbike', 'motorcycle'].includes(normalized)) return 'bike';
  if (['scooty', 'scooter'].includes(normalized)) return 'scooty';
  if (['bus', 'minibus', 'shuttle'].includes(normalized)) return 'bus';
  return 'taxi';
};

export default function MainLayout() {
  const { user, profile, refreshProfile, logout } = useAuth();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [source, setSource] = useState<{ lat: number; lng: number } | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [destination, setDestination] = useState<{ lat: number; lng: number } | null>(null);
  const [sourceQuery, setSourceQuery] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  // City suggestions state
  const [sourceSuggestions, setSourceSuggestions] = useState<any[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<any[]>([]);
  const [showSourceSuggestions, setShowSourceSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);
  const [activeRoute, setActiveRoute] = useState<{ lat: number; lng: number }[] | null>(null);
  const [hazardAlert, setHazardAlert] = useState<string | null>(null);
  const [isReporting, setIsReporting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showOverlays, setShowOverlays] = useState({ police: false, ngo: false, hazards: true });
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [availableDrivers, setAvailableDrivers] = useState<any[]>([]);
  const [isBookingMode, setIsBookingMode] = useState(false);
  const [bookingRequests, setBookingRequests] = useState<any[]>([]);
  const [liveObstacles, setLiveObstacles] = useState<any[]>([]);
  const [obstacleStats, setObstacleStats] = useState<any[]>([]);
  const [isObstacleSidebarOpen, setIsObstacleSidebarOpen] = useState(false);
  const [routingServiceStatus, setRoutingServiceStatus] = useState<string>('ready');
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [safetyPrediction, setSafetyPrediction] = useState<{ riskLevel: string; score: number; details?: RouteSafetyInfo } | null>(null);
  const [allHubs, setAllHubs] = useState<any[]>([]);
  const [historicalIncidents, setHistoricalIncidents] = useState<any[]>([]);
  const [safetyAudits, setSafetyAudits] = useState<SafetyAudit[]>([]);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [selectedDriverForReview, setSelectedDriverForReview] = useState<any | null>(null);
  const [safetyTimer, setSafetyTimer] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [offeredTrip, setOfferedTrip] = useState<Trip | null>(null);
  const [selectedTier, setSelectedTier] = useState<'economy' | 'premium' | 'secure'>('economy');
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleType>('taxi');
  const [estimatedPrice, setEstimatedPrice] = useState<number>(0);
  const [tripDistance, setTripDistance] = useState<number>(0);
  const [agentDataError, setAgentDataError] = useState<string | null>(null);
  const [sosAlerts, setSosAlerts] = useState<any[]>([]);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [focusLocation, setFocusLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [pendingDrivers, setPendingDrivers] = useState<any[]>([]);
  const [allDrivers, setAllDrivers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allIncidents, setAllIncidents] = useState<any[]>([]);
  const [unverifiedIncidents, setUnverifiedIncidents] = useState<any[]>([]);
  const [agentTab, setAgentTab] = useState<'command' | 'drivers' | 'incidents' | 'ngos' | 'users'>('command');
  const [isEditingHub, setIsEditingHub] = useState<SafetyHub | null>(null);
  const [isEditingIncident, setIsEditingIncident] = useState<Incident | null>(null);
  const [isEditingUser, setIsEditingUser] = useState<any | null>(null);
  const [driverSearchQuery, setDriverSearchQuery] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [isAddingHub, setIsAddingHub] = useState(false);
  const activeRouteRef = useRef<{ lat: number; lng: number }[] | null>(null);
  const routeObstacleDataLockedRef = useRef(false);
  const latestRouteRequestRef = useRef(0);

  const withObstaclePercentages = useCallback((stats: any[]) => {
    if (!Array.isArray(stats) || stats.length === 0) return [];
    const total = stats.reduce((sum, s) => sum + (Number(s?.count) || 0), 0);
    if (total <= 0) {
      return stats.map(s => ({
        ...s,
        percentage: Number.isFinite(Number(s?.percentage)) ? Number(s.percentage) : 0
      }));
    }
    return stats.map(s => {
      const count = Number(s?.count) || 0;
      const current = Number(s?.percentage);
      const percentage =
        Number.isFinite(current) && current > 0 ? current : Math.round((count / total) * 100);
      return { ...s, percentage };
    });
  }, []);

  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);

  const clearRoute = useCallback(() => {
    latestRouteRequestRef.current += 1;
    routeObstacleDataLockedRef.current = false;
    setIsSearching(false);
    setActiveRoute(null);
    setDestination(null);
    setRouteError(null);
    setSafetyPrediction(null);
    setTripDistance(0);
  }, []);

  const visiblePoliceStations = useMemo(() => {
    const searchedArea = (sourceQuery || destQuery).trim().toLowerCase();
    let policeStations = SAFETY_DATA.filter(hub => hub.type === 'police');

    if (searchedArea) {
      const isCoordinateSearch = /^\s*-?[\d.]+\s*,\s*-?[\d.]+\s*$/.test(searchedArea);
      if (!isCoordinateSearch) {
        const areaStations = policeStations.filter(station => {
          const nameMatch = station.name.toLowerCase().includes(searchedArea);
          const cityMatch = station.city.toLowerCase().includes(searchedArea);
          return nameMatch || cityMatch;
        });

        if (areaStations.length > 0) {
          policeStations = areaStations;
        }
      }
    }

    return policeStations;
  }, [sourceQuery, destQuery]);

  const policeStationsByCity = useMemo(() => {
    const counts = visiblePoliceStations.reduce((acc, station) => {
      acc[station.city] = (acc[station.city] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts)
      .map(([city, count]) => ({ city, count: Number(count) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [visiblePoliceStations]);

  const vehicleRecommendations = useMemo(() => {
    const distanceKm = tripDistance || (source && destination ? getDistance(source.lat, source.lng, destination.lat, destination.lng) / 1000 : 0);
    const safetyScore = safetyPrediction?.score ?? 75;
    const riskPenalty = Math.max(0, 100 - safetyScore);
    const routeIsLong = distanceKm > 12;
    const routeIsShort = distanceKm > 0 && distanceKm <= 6;

    const options = [
      {
        type: 'bike' as VehicleType,
        label: 'Bike',
        baseFare: 25,
        perKm: 9,
        eta: Math.max(4, Math.round(distanceKm * 2.2)),
        score: 72 + (routeIsShort ? 18 : 0) - (routeIsLong ? 20 : 0) - riskPenalty * 0.25,
        reason: routeIsShort ? 'fastest for short routes' : 'quick but less ideal for long or high-risk routes'
      },
      {
        type: 'scooty' as VehicleType,
        label: 'Scooty',
        baseFare: 22,
        perKm: 8,
        eta: Math.max(5, Math.round(distanceKm * 2.5)),
        score: 70 + (distanceKm <= 10 ? 14 : 0) - (routeIsLong ? 15 : 0) - riskPenalty * 0.2,
        reason: 'balanced low-cost option for nearby travel'
      },
      {
        type: 'bus' as VehicleType,
        label: 'Bus',
        baseFare: 15,
        perKm: 4,
        eta: Math.max(12, Math.round(distanceKm * 4.5)),
        score: 62 + (distanceKm >= 8 ? 18 : 0) - (routeIsShort ? 8 : 0) - riskPenalty * 0.1,
        reason: 'cheapest for longer distance, slower pickup'
      },
      {
        type: 'taxi' as VehicleType,
        label: 'Taxi',
        baseFare: 55,
        perKm: 15,
        eta: Math.max(6, Math.round(distanceKm * 2.8)),
        score: 76 + (routeIsLong ? 12 : 0) + riskPenalty * 0.25,
        reason: 'safest for longer or higher-risk routes'
      }
    ];

    return options
      .map(option => ({
        ...option,
        fare: Math.round(option.baseFare + distanceKm * option.perKm),
        score: Math.max(1, Math.round(option.score))
      }))
      .sort((a, b) => b.score - a.score);
  }, [destination, safetyPrediction?.score, source, tripDistance]);

  const recommendedVehicle = vehicleRecommendations[0];
  const selectedVehicleRecommendation = vehicleRecommendations.find(option => option.type === selectedVehicleType) || recommendedVehicle;

  useEffect(() => {
    if (recommendedVehicle && !activeTrip) {
      setSelectedVehicleType(recommendedVehicle.type);
    }
  }, [activeTrip, recommendedVehicle?.type]);

  // --- CORE TACTICAL FUNCTIONS ---
  const triggerSOS = async () => {
    if (!userLocation) {
      alert("Location Error: We cannot trigger SOS without knowing your current coordinates. Please ensure location permissions are granted.");
      return;
    }
    if (!profile) {
      alert("Auth Error: Safety profile not loaded. Please try again or re-login.");
      return;
    }

    setIsSOSActive(true);
    
    try {
      // 1. Voice feedback
      const utterance = new SpeechSynthesisUtterance("SOS Activated. I am notifying your emergency contacts and local authorities with your real-time coordinates.");
      window.speechSynthesis.speak(utterance);

      // 2. Real API Call for Email Dispatch
      const response = await fetch('/api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: profile.name || user?.email?.split('@')[0] || 'Anonymous User',
          email: user?.email,
          location: userLocation,
          emergencyEmails: profile.emergencyEmails || []
        })
      });

      // 3. Update Database for Agent Visibility
      try {
        const res = await api.createTrip({
          status: 'sos',
          start_lat: userLocation.lat,
          start_lon: userLocation.lng,
          end_lat: userLocation.lat,
          end_lon: userLocation.lng
        });
        setActiveTrip({ id: res.id, status: 'sos' } as Trip);
      } catch (dbErr) {
        console.error("DB SOS Error:", dbErr);
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Failed to send SOS signal via server");
      }
      
      const resData = await response.json();
      if (resData.mode === "simulated") {
        alert("SOS LOGGED: SMTP is not configured in secrets, so the alert was logged to the server console instead of being emailed.");
      } else {
        alert("SOS SENT! Real-time location is being shared with emergency contacts.");
      }
    } catch (error: any) {
      console.error("SOS Error:", error);
      
      const isAuthError = error.message.includes("Authentication") || error.message.includes("535");
      const errorMessage = isAuthError 
        ? `${error.message}\n\nTIP: For Gmail, you must use an "App Password" (16 characters) instead of your regular password. Go to Google Account -> Security -> 2-Step Verification -> App Passwords.`
        : error.message;

      const mapsLink = `https://www.google.com/maps?q=${userLocation.lat},${userLocation.lng}`;
      const fallbackSubject = encodeURIComponent(`🚨 EMERGENCY SOS: ${user?.email?.split('@')[0]} Needs Help`);
      const fallbackBody = encodeURIComponent(`I have triggered an SOS from SafeRouteX. My current location is: ${mapsLink}\n\nCoordinates: ${userLocation.lat}, ${userLocation.lng}\n\n(Alert failed to dispatch automatically due to: ${error.message})`);
      const mailto = `mailto:${profile.emergencyEmails?.join(',')}?subject=${fallbackSubject}&body=${fallbackBody}`;

      if (window.confirm(`SOS Dispatch Error: ${errorMessage}\n\nWould you like to send the emergency alert MANUALLY using your device's email app?`)) {
        window.location.href = mailto;
      }
    }
  };

  const startTrip = async () => {
    if (!activeTrip?.id) return;
    try {
      await api.updateTrip(activeTrip.id, { status: 'active' });
      setActiveTrip({ ...activeTrip, status: 'active' });
      const msg = "Mission started. Follow the safe path to the destination.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Start Trip Error:", e);
    }
  };

  const endTrip = async () => {
    if (!activeTrip?.id) return;
    try {
      await api.updateTrip(activeTrip.id, { status: 'finished' });
      setActiveTrip(null);
      const msg = "Mission accomplished. Safe transit completed.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (err) {
      console.error("End Trip Error:", err);
    }
  };

  const acceptTrip = async (tripId: string) => {
    try {
      await api.acceptTrip(tripId);
      refreshProfile();
      alert("Trip accepted! You can start the journey now.");
    } catch (e) {
      console.error("Accept Trip Error:", e);
      alert("Failed to accept trip.");
    }
  };

  const bookDriver = async (driverId?: string) => {
    const startPoint = source || userLocation;
    if (!user || !startPoint || !activeRoute) {
      alert("Please plot a safe path first.");
      return;
    }
    
    try {
      const tierMultiplier = selectedTier === 'secure' ? 2.2 : selectedTier === 'premium' ? 1.5 : 1;
      let closest;
      if (driverId) {
        const drivers = await api.getDrivers();
        closest = drivers.find((d: any) => d.id === driverId);
        if (!closest?.isVerified || !closest?.isOnline) {
          alert("This driver is not available. Please select an approved online driver.");
          await findVerifiedDrivers();
          return;
        }
      } else {
        const drivers = await api.getDrivers();
        const available = drivers.filter((d: any) => d.isOnline && d.isVerified && normalizeVehicleType(d.vehicle_type || d.vehicleType) === selectedVehicleType);
        
        if (available.length === 0) {
          alert(`No active ${selectedVehicleType} drivers found in your sector. Please try another vehicle type.`);
          return;
        }

        // Matching logic: prefer the nearest registered driver for the selected vehicle type.
        closest = available
          .map((d: any) => ({
            ...d,
            distance: d.current_lat && d.current_lon && userLocation
              ? getDistance(userLocation.lat, userLocation.lng, d.current_lat, d.current_lon)
              : null
          }))
          .sort((a: any, b: any) => (a.distance ?? Infinity) - (b.distance ?? Infinity))[0]; 
      }

      if (!closest) {
        alert("Selected driver is no longer available.");
        return;
      }
      const requestedVehicleType = normalizeVehicleType(closest.vehicle_type || closest.vehicleType);
      const selectedFare = vehicleRecommendations.find(v => v.type === requestedVehicleType)?.fare || (50 + (tripDistance * 15));
      
      // Create booking request instead of direct trip
      const bookingRequest = await api.createBookingRequest({
        driver_id: closest.id,
        pickup_lat: startPoint.lat,
        pickup_lon: startPoint.lng,
        pickup_address: sourceQuery || "Current Location",
        dropoff_lat: destination?.lat || startPoint.lat,
        dropoff_lon: destination?.lng || startPoint.lng,
        dropoff_address: destQuery || "Destination",
        requested_vehicle_type: requestedVehicleType,
        estimated_price: Math.round(selectedFare * tierMultiplier),
        distance_km: tripDistance,
        tier: selectedTier
      });

      setIsBookingMode(false);
      const msg = `Booking request sent to ${closest.name || closest.displayName || 'the driver'}. They will be notified and can accept or reject your request.`;
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
      
      // Refresh booking requests
      fetchBookingRequests();
    } catch (error) {
      console.error("Book Driver Error:", error);
      alert("Failed to request trip. Please try again.");
    }
  };

  // Voice Assistant logic
  const startListening = () => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser. Please use a modern browser like Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      const utterance = new SpeechSynthesisUtterance("SafeRoute assistant is listening. Speak your command.");
      utterance.rate = 1.1;
      window.speechSynthesis.speak(utterance);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      console.error("Speech Error:", event.error);
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const command = event.results[0][0].transcript.toLowerCase();
      console.log("Voice Command Recognized:", command);
      
      const feedback = (msg: string) => {
        const u = new SpeechSynthesisUtterance(msg);
        window.speechSynthesis.speak(u);
      };

      if (command.includes('sos') || command.includes('help') || command.includes('emergency')) {
        feedback("Emergency protocol initiated. Triggering SOS.");
        triggerSOS();
      } else if (command.includes('police')) {
        const newState = !showOverlays.police;
        setShowOverlays(prev => ({ ...prev, police: newState }));
        feedback(`Toggling police stations ${newState ? 'on' : 'off'}.`);
      } else if (command.includes('hub') || command.includes('ngo')) {
        const newState = !showOverlays.ngo;
        setShowOverlays(prev => ({ ...prev, ngo: newState }));
        feedback(`Toggling safety hubs ${newState ? 'on' : 'off'}.`);
      } else if (command.includes('hazard') || command.includes('report')) {
        feedback("Initiating pothole report at current location.");
        reportIncident('pothole');
      } else if (command.includes('trip') || command.includes('start') || command.includes('navigate')) {
        feedback("Calculating the safest route for you now.");
        calculateBalancedRoute();
      } else {
        feedback("Command not recognized. You can say S O S, Show Police, or Report Hazard.");
      }
    };

    recognition.start();
  };
  
  // Real-time voice alert ref to avoid repetitive speech
  const lastAlertTime = useRef(0);

  // Fetch booking requests for all users
  useEffect(() => {
    if (user && profile) {
      fetchBookingRequests();
      // Poll frequently so driver dashboards show new user ride requests quickly.
      const interval = setInterval(fetchBookingRequests, 5000);
      return () => clearInterval(interval);
    }
  }, [user, profile]);

  // Fetch live obstacles immediately and then poll for updates
  useEffect(() => {
    // Fetch immediately when component mounts, but only if no search data is locked
    if (!routeObstacleDataLockedRef.current) {
      fetchLiveObstacles();
    }
    
    // Set up polling when user location is available, but don't overwrite search data
    if (userLocation) {
      const interval = setInterval(() => {
        // Only fetch if we don't have search-specific data (no route is locked)
        if (!routeObstacleDataLockedRef.current) {
          fetchLiveObstacles();
        }
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [userLocation]);

  // Fetch Pune incident data when search queries change (with debounce)
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      const searchedArea = sourceQuery || destQuery;
      
      console.log("🔍 Search effect triggered:", { sourceQuery, destQuery, searchedArea });
      
      if (routeObstacleDataLockedRef.current) {
        console.log("Route is active; keeping route-specific obstacle chart data.");
        return;
      }

      if (searchedArea && searchedArea.trim()) {
        // Search is active - fetch Pune incident data for specific road
        console.log("✅ Search is active, fetching data for:", searchedArea.trim());
        fetchPuneIncidentData(searchedArea.trim());
      } else {
        // Search is cleared - show default obstacle data
        console.log("🔄 No search active - showing default obstacle data");
        fetchLiveObstacles();
      }
    }, 1500); // 1500ms debounce (increased to reduce frequency)

    return () => clearTimeout(debounceTimer);
  }, [sourceQuery, destQuery]);

  // 0. Fetch Driver Data if applicable
  useEffect(() => {
    if (user && profile?.role === UserRole.DRIVER) {
      const fetchDriverProfile = async () => {
        try {
          const drivers = await api.getDrivers();
          const me = drivers.find((d: any) => d.id === user.id);
          if (me) {
            setDriverProfile({
              userId: me.id,
              name: me.name,
              mobile: me.mobile,
              licenseNumber: me.license_number,
              isVerified: !!me.is_verified,
              rating: me.rating || 4.8,
              completedTrips: me.completedTrips || 0,
              vehicleInfo: {
                type: normalizeVehicleType(me.vehicle_type || me.vehicleType),
                plate: me.nameplate || 'Unknown',
                color: me.vehicle_color || 'black'
              }
            });
            setIsOnline(!!me.is_online);
          }
        } catch (e) {
          console.error("Fetch Driver Profile Error:", e);
        }
      };
      fetchDriverProfile();
    }
  }, [user, profile]);

  useEffect(() => {
    if (user && profile?.role === UserRole.DRIVER && userLocation) {
      const updateLocation = async () => {
        try {
          await api.updateDriverLocation(userLocation.lat, userLocation.lng);
        } catch (e) {
          console.error("Update Driver Location Error:", e);
        }
      };
      updateLocation();
      const interval = setInterval(updateLocation, 10000);
      return () => clearInterval(interval);
    }
  }, [user, profile, userLocation]);

  useEffect(() => {
    if (user && profile?.role === UserRole.DRIVER) {
      const fetchDriver = async () => {
        try {
          const trips = await api.getTrips();
          const active = trips.find((t: any) => t.status === 'active' || t.status === 'sos' || t.status === 'accepted');
          if (active) setActiveTrip(active);
          
          const offer = trips.find((t: any) => t.status === 'offered');
          if (offer && !offeredTrip) {
            setOfferedTrip(offer);
            const utterance = new SpeechSynthesisUtterance("Incoming ride request. Check your screen to accept or decline.");
            window.speechSynthesis.speak(utterance);
          } else if (!offer) {
            setOfferedTrip(null);
          }
        } catch (e) {
          console.error("Fetch Driver Error:", e);
        }
      };
      fetchDriver();
      const interval = setInterval(fetchDriver, 5000);
      return () => clearInterval(interval);
    }
  }, [user, profile, offeredTrip]);

  const toggleOnline = async () => {
    try {
      const newState = !isOnline;
      await api.updateDriverStatus(newState);
      setIsOnline(newState);
      const msg = newState ? "You are now online and ready for requests." : "You are now offline.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Toggle Online Error:", e);
    }
  };

  const respondToOffer = async (action: 'accept' | 'decline') => {
    if (!offeredTrip?.id) return;
    try {
      await api.respondToTripOffer(offeredTrip.id, action);
      if (action === 'accept') {
        const trips = await api.getTrips();
        const accepted = trips.find((t: any) => t.id === offeredTrip.id);
        if (accepted) setActiveTrip(accepted);
      }
      setOfferedTrip(null);
    } catch (e) {
      console.error("Respond Error:", e);
    }
  };

  // 1. Get User Location
  const lastUploadTime = useRef(0);

  useEffect(() => {
    if ("geolocation" in navigator) {
      console.log("🗺️ Setting up high-precision GPS tracking");
      
      // Enhanced geolocation options for maximum accuracy
      const highAccuracyOptions = {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0, // Force fresh location
        desiredAccuracy: 10 // Target 10-meter accuracy
      };
      
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          const accuracy = pos.coords.accuracy;
          const altitude = pos.coords.altitude;
          const altitudeAccuracy = pos.coords.altitudeAccuracy;
          const heading = pos.coords.heading;
          const speed = pos.coords.speed;
          
          console.log("📍 GPS Location Update:");
          console.log("🔢 Coordinates:", newLoc);
          console.log("📏 Accuracy:", accuracy, "meters");
          console.log("⛰️ Altitude:", altitude, "meters");
          console.log("🧭 Heading:", heading, "degrees");
          console.log("🚀 Speed:", speed, "m/s");
          console.log("📊 Timestamp:", new Date(pos.timestamp).toISOString());
          
          // Validate location accuracy and prevent wrong locations from overriding correct ones
          if (accuracy > 100) {
            console.log("⚠️ Low accuracy location detected (>100m), checking if we should keep current location");
            // Only use low accuracy if we don't have a location yet
            if (!userLocation) {
              setUserLocation(newLoc);
              console.log("📍 Using low accuracy location as initial location");
            } else {
              console.log("📍 Keeping existing high-accuracy location");
              return; // Don't update with low accuracy location
            }
          }
          
          // Validate location is within reasonable bounds (worldwide first, then India)
          if (newLoc.lat >= -90 && newLoc.lat <= 90 && newLoc.lng >= -180 && newLoc.lng <= 180) {
            console.log("🌍 Valid worldwide coordinates detected");
            
            // Check if it's in India (your expected region)
            const inIndia = newLoc.lat >= 6.7 && newLoc.lat <= 37.1 && newLoc.lng >= 68.7 && newLoc.lng <= 97.3;
            if (inIndia) {
              console.log("🇮🇳 Location confirmed in India - using precise GPS coordinates");
              setUserLocation(newLoc);
            } else {
              console.log("⚠️ Location outside India detected:", newLoc);
              
              // Check if this might be a wrong location (like Australia)
              const isLikelyWrongLocation = 
                (newLoc.lat < -10 && newLoc.lng > 110) || // Australia region
                (newLoc.lat > 60 && newLoc.lng < -50) || // Greenland/Arctic
                (Math.abs(newLoc.lat) > 85); // Near poles
              
              if (isLikelyWrongLocation) {
                console.log("❌ Likely wrong location detected (Australia/Greenland/Poles), ignoring");
                console.log("📍 Keeping existing location:", userLocation);
                return; // Don't update with likely wrong location
              }
              
              console.log("🔍 This might be your actual location - using precise GPS coordinates");
              setUserLocation(newLoc); // Use actual location even if outside India
            }
          } else {
            console.log("❌ Invalid coordinates detected - ignoring");
          }
          
          // Update active trip location in Firestore with throttling (every 15 seconds)
          if (activeTrip?.id && Date.now() - lastUploadTime.current > 15000) {
            const updateData: any = {};
            if (profile?.role === UserRole.DRIVER) {
              updateData.driver_lat = newLoc.lat;
              updateData.driver_lon = newLoc.lng;
            } else {
              updateData.current_lat = newLoc.lat;
              updateData.current_lon = newLoc.lng;
              updateData.route = activeTrip.route ? [...activeTrip.route, newLoc] : [newLoc];
            }

            api.updateTrip(activeTrip.id, updateData).then(() => {
              lastUploadTime.current = Date.now();
            }).catch(e => console.error("Trip Update Error:", e));
          }
        },
        (err) => {
          console.error("❌ GPS Location Error:");
          console.error("🔴 Error Code:", err.code);
          console.error("🔴 Error Message:", err.message);
          
          // Provide specific error handling
          switch(err.code) {
            case 1:
              console.log("🚫 Location permission denied by user");
              alert("Location permission is required for accurate routing. Please enable location access in your browser settings.");
              break;
            case 2:
              console.log("📡 Location unavailable (network or satellite issue)");
              // Don't show alert for this, just log it
              break;
            case 3:
              console.log("⏰ Location request timeout");
              // Don't show alert for this, just log it
              break;
            default:
              console.log("❓ Unknown location error");
          }
        },
        highAccuracyOptions
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [activeTrip?.id, activeTrip?.route, profile?.role]);

  // Recovery Listener for current user's trip
  useEffect(() => {
    if (!user) return;
    const fetchActiveTrip = async () => {
      try {
        const trips = await api.getTrips();
        const active = trips.find((t: any) => ['offered', 'accepted', 'active', 'sos'].includes(t.status));
        if (active) {
           if (active.status === 'declined' && activeTrip?.status !== 'declined') {
              alert("Driver declined the request. Looking for another unit...");
              // Logic to re-match could go here
           }
           setActiveTrip(active);
        } else {
           setActiveTrip(null);
        }
      } catch (e) {
        console.error("Fetch Active Trip Error:", e);
      }
    };
    fetchActiveTrip();
    const interval = setInterval(fetchActiveTrip, 20000);
    return () => clearInterval(interval);
  }, [user]);

  // 2. Load Incidents (Merged listener for all users)
  useEffect(() => {
    if (!user || !profile) return;
    
    const fetchData = async () => {
      try {
        const [incidentsData, hubsData] = await Promise.all([
          api.getIncidents(),
          api.getHubs()
        ]);
        
        // Map backend format to frontend format
        const mappedIncidents = incidentsData.map((inc: any) => ({
          ...inc,
          location: { lat: inc.lat, lng: inc.lon },
          isVerified: !!inc.verified,
          reporterId: inc.reporter_id,
          createdAt: inc.timestamp ? { seconds: Math.floor(new Date(inc.timestamp).getTime() / 1000) } : { seconds: 0 }
        }));

        const combined = [...INITIAL_INCIDENTS, ...mappedIncidents];
        const unique = Array.from(new Map(combined.map(i => [i.id || i.title, i])).values());
        setIncidents(unique);

        const mappedHubs = hubsData.map((h: any) => ({
          ...h,
          location: { lat: h.lat, lng: h.lon },
          phoneNumber: h.phone
        }));
        setAllHubs(mappedHubs);
        
        // IMPORTANT: Don't clear activeRoute during polling - preserve user's route
        console.log("🔄 Data refreshed, preserving activeRoute:", activeRoute);
      } catch (e) {
        console.error("Fetch Data Error:", e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [user, profile]);

  useEffect(() => {
    if (!user) return;
    const fetchAudits = async () => {
      try {
        const res = await api.getTrips(); // Placeholder or dedicated audit endpoint
        // setSafetyAudits(res);
      } catch (e) {
        console.error("Fetch Audits Error:", e);
      }
    };
    fetchAudits();
    const interval = setInterval(fetchAudits, 60000);
    return () => clearInterval(interval);
  }, [user]);

  // Safety Timer Logic (Uber)
  useEffect(() => {
    let interval: any;
    if (activeTrip?.status === 'active' && safetyTimer !== null) {
      interval = setInterval(() => {
        setSafetyTimer(prev => {
          if (prev === null) return null;
          if (prev <= 1) {
             clearInterval(interval);
             triggerSOS(); // Auto-SOS if timer expires
             return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTrip?.status, safetyTimer]);

  // 3. Safety Check (300m rule)
  useEffect(() => {
    if (!userLocation || incidents.length === 0 || activeTrip?.status !== 'active') {
      setHazardAlert(null);
      return;
    }

    const findNearbyHazard = () => {
      for (const incident of incidents) {
        const dist = getDistance(userLocation.lat, userLocation.lng, incident.location.lat, incident.location.lng);
        if (dist < 300) { // 300 meters
          return incident;
        }
      }
      return null;
    };

    const hazard = findNearbyHazard();
    if (hazard) {
      const msg = `Verified ${hazard.type} ahead. Please slow down.`;
      setHazardAlert(msg);
      
      // Voice alert every 60 seconds
      if (Date.now() - lastAlertTime.current > 60000) {
        const utterance = new SpeechSynthesisUtterance(msg);
        window.speechSynthesis.speak(utterance);
        lastAlertTime.current = Date.now();
      }
    } else {
      setHazardAlert(null);
    }
  }, [userLocation, incidents]);

  // Derived state for driver view
  const activePassengers = profile?.role === UserRole.DRIVER && activeTrip ? [activeTrip] : [];

  // 4. Geocoding and Route Calculation
  const geocode = async (query: string) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'SafeRouteX-App'
        }
      });
      if (!res.ok) throw new Error(`Nominatim returned ${res.status}`);
      const data = await res.json();
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch (err: any) {
      console.error("Geocoding error:", err);
      // Fallback to a hardcoded city center if search fails to prevent "Failed to fetch" block
      if (query.toLowerCase().includes('pune')) return { lat: 18.5204, lng: 73.8567 };
    }
    return null;
  };

  // Helper: Detect if string is coordinates
  const parseCoords = (query: string) => {
    const parts = query.split(',').map(p => p.trim());
    if (parts.length === 2) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (!isNaN(lat) && !isNaN(lng)) {
        return { lat, lng };
      }
    }
    return null;
  };

  // Validate if location is within India bounds
  const isValidIndianLocation = (location: { lat: number; lng: number }) => {
    // India boundaries: approximately 6.7°N to 37.1°N latitude, 68.7°E to 97.3°E longitude
    const inIndiaLat = location.lat >= 6.7 && location.lat <= 37.1;
    const inIndiaLng = location.lng >= 68.7 && location.lng <= 97.3;
    
    console.log("🇮🇳 Location validation:", { lat: location.lat, lng: location.lng });
    console.log("🇮🇳 In India bounds:", { inIndiaLat, inIndiaLng });
    
    return inIndiaLat && inIndiaLng;
  };

  // Manual location refresh function with high precision
  const refreshLocation = () => {
    console.log("🔄 Manually refreshing location with high precision...");
    
    if ("geolocation" in navigator) {
      // Show loading state
      const loadingMessage = document.createElement('div');
      loadingMessage.textContent = '🔄 Getting your precise location...';
      loadingMessage.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #3b82f6; color: white; padding: 10px 20px; border-radius: 8px; z-index: 9999; font-weight: bold;';
      document.body.appendChild(loadingMessage);
      
      // High precision location options
      const highPrecisionOptions = {
        enableHighAccuracy: true,
        timeout: 30000, // Longer timeout for better accuracy
        maximumAge: 0, // Force fresh location
        desiredAccuracy: 5 // Target 5-meter accuracy
      };
      
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          const accuracy = pos.coords.accuracy;
          const altitude = pos.coords.altitude;
          const heading = pos.coords.heading;
          const speed = pos.coords.speed;
          
          console.log("🚀 High-precision location refresh successful!");
          console.log("📊 Your exact coordinates:", newLoc);
          console.log("📏 GPS Accuracy:", accuracy, "meters");
          console.log("⛰️ Altitude:", altitude, "meters");
          console.log("🧭 Heading:", heading, "degrees");
          console.log("🚀 Speed:", speed, "m/s");
          console.log("⏰ Timestamp:", new Date(pos.timestamp).toISOString());
          
          // Reverse geocode to get city name for verification
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${newLoc.lat}&lon=${newLoc.lng}&zoom=10`, {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'SafeRouteX-App'
            }
          })
          .then(response => response.json())
          .then(data => {
            const cityName = data.address?.city || data.address?.town || data.address?.village || 'Unknown';
            const stateName = data.address?.state || 'Unknown';
            const countryName = data.address?.country || 'Unknown';
            
            console.log("🏙️ Detected Location:", cityName, ",", stateName, ",", countryName);
            console.log("📋 Full Address:", data.display_name);
            
            // Always use the actual GPS coordinates regardless of location
            console.log("✅ Using your actual GPS coordinates for routing");
            setUserLocation(newLoc);
            
            // Update loading message
            loadingMessage.textContent = `✅ Location found: ${cityName}, ${stateName} (${accuracy}m accuracy)`;
            loadingMessage.style.background = '#10b981';
            
            // Remove message after 5 seconds
            setTimeout(() => {
              if (document.body.contains(loadingMessage)) {
                document.body.removeChild(loadingMessage);
              }
            }, 5000);
          })
          .catch(err => {
            console.log("⚠️ Could not reverse geocode, but using GPS coordinates anyway");
            console.log("📍 Using your actual GPS coordinates:", newLoc);
            setUserLocation(newLoc);
            
            loadingMessage.textContent = `✅ GPS location acquired (${accuracy}m accuracy)`;
            loadingMessage.style.background = '#10b981';
            
            setTimeout(() => {
              if (document.body.contains(loadingMessage)) {
                document.body.removeChild(loadingMessage);
              }
            }, 3000);
          });
        },
        (err) => {
          console.error("❌ High-precision location refresh failed:", err);
          console.error("🔴 Error Code:", err.code);
          console.error("🔴 Error Message:", err.message);
          
          // Specific error handling
          switch(err.code) {
            case 1:
              loadingMessage.textContent = '❌ Location permission denied';
              loadingMessage.style.background = '#ef4444';
              break;
            case 2:
              loadingMessage.textContent = '❌ Location unavailable (check GPS/network)';
              loadingMessage.style.background = '#ef4444';
              break;
            case 3:
              loadingMessage.textContent = '❌ Location timeout (try again)';
              loadingMessage.style.background = '#ef4444';
              break;
            default:
              loadingMessage.textContent = '❌ Location error occurred';
              loadingMessage.style.background = '#ef4444';
          }
          
          setTimeout(() => {
            if (document.body.contains(loadingMessage)) {
              document.body.removeChild(loadingMessage);
            }
          }, 3000);
          
          // Use Kolhapur fallback only if location completely fails
          const kolhapurLocation = { lat: 16.7028, lng: 74.2405 };
          setUserLocation(kolhapurLocation);
        },
        highPrecisionOptions
      );
    } else {
      console.log("❌ Geolocation not supported");
      alert('Geolocation is not supported by your browser.');
    }
  };

  // Get city suggestions based on query
  const getCitySuggestions = (query: string) => {
    const cities = [
      { name: 'Pune', lat: 18.5204, lng: 73.8567 },
      { name: 'Kolhapur', lat: 16.7028, lng: 74.2405 },
      { name: 'Satara', lat: 17.6847, lng: 73.9856 },
      { name: 'Sangli', lat: 16.8524, lng: 74.5815 },
      { name: 'Mumbai', lat: 19.0760, lng: 72.8777 },
      { name: 'Nashik', lat: 19.9975, lng: 73.7898 },
      { name: 'Aurangabad', lat: 19.8762, lng: 75.3433 },
      { name: 'Nagpur', lat: 21.1458, lng: 79.0882 },
      { name: 'Solapur', lat: 17.6599, lng: 75.9064 },
      { name: 'Amravati', lat: 20.9370, lng: 77.7796 }
    ];

    if (!query.trim()) return [];

    const normalizedQuery = query.toLowerCase().trim();
    console.log("🔍 Searching for:", normalizedQuery);
    
    const suggestions = cities.filter(city => 
      city.name.toLowerCase().includes(normalizedQuery)
    ).slice(0, 5);
    
    console.log("📍 Found suggestions:", suggestions);
    return suggestions;
  };

  // Handle "Your Location" selection
  const handleYourLocation = (type: 'source' | 'dest') => {
    console.log("📍 Your Location clicked, type:", type);
    console.log("📍 Current userLocation:", userLocation);
    
    if (userLocation) {
      const location = { lat: userLocation.lat, lng: userLocation.lng };
      console.log("📍 Using existing location:", location);
      
      if (type === 'source') {
        setSource(location);
        setSourceQuery('Your Location');
        setShowSourceSuggestions(false);
        setSourceSuggestions([]);
        console.log("📍 Source set to Your Location:", location);
        
        // Calculate route if destination is already set
        if (destination) {
          console.log("🚀 Calculating route from Your Location to destination:", destination);
          calculateBalancedRoute({ start: location });
        }
      } else {
        setDestination(location);
        setDestQuery('Your Location');
        setShowDestSuggestions(false);
        setDestSuggestions([]);
        console.log("🎯 Destination set to Your Location:", location);
        
        // Calculate route if source is already set
        if (source) {
          console.log("🚀 Calculating route from source to Your Location:", source);
          calculateBalancedRoute({ end: location });
        }
      }
    } else {
      console.log("❌ No user location available, requesting permission...");
      refreshLocation();
      // Retry after getting location
      setTimeout(() => handleYourLocation(type), 2000);
    }
  };

  // Handle city suggestion selection
  const handleCitySelection = (city: any, type: 'source' | 'dest') => {
    const location = { lat: city.lat, lng: city.lng };
    console.log("🏙️ City selected:", city.name, "Location:", location, "Type:", type);
    
    if (type === 'source') {
      setSource(location);
      setSourceQuery(city.name);
      setShowSourceSuggestions(false);
      setSourceSuggestions([]);
      console.log("📍 Source set to:", city.name, location);
    } else {
      setDestination(location);
      setDestQuery(city.name);
      setShowDestSuggestions(false);
      setDestSuggestions([]);
      console.log("🎯 Destination set to:", city.name, location);
    }
    
    // Calculate route if both points are set
    if (type === 'source' && destination) {
      console.log("🚀 Calculating route from new source to existing destination");
      calculateBalancedRoute({ start: location });
    } else if (type === 'dest' && source) {
      console.log("🚀 Calculating route from existing source to new destination");
      calculateBalancedRoute({ end: location });
    }
  };

  const calculateBalancedRoute = async (params?: { start?: { lat: number; lng: number }, end?: { lat: number; lng: number } }) => {
    const routeRequestId = latestRouteRequestRef.current + 1;
    latestRouteRequestRef.current = routeRequestId;
    setRouteError(null);
    setIsSearching(true);
    routeObstacleDataLockedRef.current = !!activeRouteRef.current?.length;
    try {
      let startPoint = params?.start || source;
      let endPoint = params?.end || destination;

      // Resolve Start Point
      if (sourceQuery && !params?.start) {
        console.log("🔍 Resolving start point from query:", sourceQuery);
        
        // Check if it's "Your Location"
        if (sourceQuery.toLowerCase() === 'your location') {
          if (userLocation) {
            startPoint = userLocation;
            console.log("📍 Using user location as start point:", userLocation);
          } else {
            console.log("❌ No user location available, refreshing...");
            refreshLocation();
            setRouteError("Getting your location... Please try again.");
            setIsSearching(false);
            return;
          }
        } else {
          const direct = parseCoords(sourceQuery);
          if (direct) {
            startPoint = direct;
            console.log("📍 Start point parsed from coordinates:", direct);
          } else {
            const geocoded = await geocode(sourceQuery);
            if (geocoded) {
              startPoint = geocoded;
              console.log("📍 Start point geocoded:", geocoded);
            } else {
              setRouteError(`Could not find starting location: "${sourceQuery}"`);
              setIsSearching(false);
              return;
            }
          }
        }
      } else if (!startPoint) {
        startPoint = userLocation;
        console.log("📍 Using user location as default start point:", userLocation);
      }

      // Resolve End Point
      if (destQuery && !params?.end) {
        console.log("🔍 Resolving end point from query:", destQuery);
        
        // Check if it's "Your Location"
        if (destQuery.toLowerCase() === 'your location') {
          if (userLocation) {
            endPoint = userLocation;
            console.log("🎯 Using user location as end point:", userLocation);
          } else {
            console.log("❌ No user location available, refreshing...");
            refreshLocation();
            setRouteError("Getting your location... Please try again.");
            setIsSearching(false);
            return;
          }
        } else {
          const direct = parseCoords(destQuery);
          if (direct) {
            endPoint = direct;
            console.log("🎯 End point parsed from coordinates:", direct);
          } else {
            const geocoded = await geocode(destQuery);
            if (geocoded) {
              endPoint = geocoded;
              console.log("🎯 End point geocoded:", geocoded);
            } else {
              setRouteError(`Could not find destination: "${destQuery}"`);
              setIsSearching(false);
              return;
            }
          }
        }
      } else if (!endPoint) {
        setRouteError("Please select a destination");
        setIsSearching(false);
        return;
      }
      
      setSource(startPoint);
      setDestination(endPoint);
      // Don't clear activeRoute immediately - let it persist until new route is calculated
      // setActiveRoute(null); // Clear previous route - REMOVED
      
      // Try OSRM endpoints with better error handling and fallback
      const osrmEndpoints = [
        `https://router.project-osrm.org/route/v1/driving/${startPoint.lng},${startPoint.lat};${endPoint.lng},${endPoint.lat}?overview=full&geometries=geojson&alternatives=true`,
        `https://routing.openstreetmap.de/routed-car/route/v1/driving/${startPoint.lng},${startPoint.lat};${endPoint.lng},${endPoint.lat}?overview=full&geometries=geojson&alternatives=true`
      ];
      
      let data;
      let success = false;
      
      for (let i = 0; i < osrmEndpoints.length; i++) {
        try {
          console.log(`Trying OSRM endpoint ${i + 1}:`, osrmEndpoints[i]);
          const res = await fetch(osrmEndpoints[i], {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'SafeRouteX-App/1.0'
            }
          });
          
          if (!res.ok) {
            throw new Error(`Endpoint ${i + 1} error (Status ${res.status})`);
          }
          
          const responseData = await res.json();
          
          // Handle different response formats
          if (i === 2) { // Brouter format
            if (responseData.features && responseData.features.length > 0) {
              data = {
                routes: [{
                  geometry: responseData.features[0].geometry,
                  distance: responseData.features[0].properties.distance,
                  duration: responseData.features[0].properties.duration
                }]
              };
              success = true;
              setRoutingServiceStatus('Using Brouter');
              break;
            }
          } else { // OSRM format
            if (responseData.routes && responseData.routes.length > 0) {
              data = responseData;
              success = true;
              setRoutingServiceStatus(`Using OSRM ${i === 0 ? 'Primary' : 'Germany'}`);
              break;
            }
          }
        } catch (error) {
          console.warn(`OSRM endpoint ${i + 1} failed:`, error.message);
          continue;
        }
      }
      
      // If all endpoints fail, create a simple fallback route
      if (!success) {
        console.warn("All OSRM endpoints failed, creating fallback route");
        
        // Create a realistic road-like fallback route
        const createRoadLikeFallback = (start: any, end: any) => {
          const coords = [];
          const steps = 15;
          
          // Calculate distance and direction
          const distance = getDistance(start.lat, start.lng, end.lat, end.lng);
          const bearing = Math.atan2(end.lng - start.lng, end.lat - start.lat);
          
          // Create waypoints that simulate road segments
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            
            // Base position along the route
            const baseLat = start.lat + (end.lat - start.lat) * t;
            const baseLng = start.lng + (end.lng - start.lng) * t;
            
            // Add realistic road-like variations
            let lat = baseLat;
            let lng = baseLng;
            
            // Add slight curves to simulate road bends
            if (i > 0 && i < steps) {
              const curveAmount = 0.002 * Math.sin(t * Math.PI * 2);
              lat += curveAmount * Math.cos(bearing + Math.PI / 2);
              lng += curveAmount * Math.sin(bearing + Math.PI / 2);
            }
            
            coords.push([lng, lat]);
          }
          
          return coords;
        };
        
        const fallbackRoute = {
          routes: [{
            geometry: {
              coordinates: createRoadLikeFallback(startPoint, endPoint)
            },
            distance: getDistance(startPoint.lat, startPoint.lng, endPoint.lat, endPoint.lng),
            duration: getDistance(startPoint.lat, startPoint.lng, endPoint.lat, endPoint.lng) * 60
          }]
        };
        
        data = fallbackRoute;
        setRoutingServiceStatus('Using fallback route');
        setRouteError("Using direct route - routing services temporarily unavailable");
      }
      
      if (data.routes && data.routes.length > 0) {
        // Scoring logic: Lower is better
        const scoredRoutes = data.routes.map((route: any) => {
          let riskScore = 0;
          const coords = route.geometry.coordinates.map((c: any) => ({ lat: c[1], lng: c[0] }));
          
          // 1. Predictive "Safety Clouds" calculation for weighted cost
          const safetyClouds = (() => {
            const sc: any[] = [];
            const r = 0.005;
            HISTORICAL_CRIMES.forEach(crime => {
              const ex = sc.find(cl => Math.abs(cl.lat - crime.location.lat) < r && Math.abs(cl.lng - crime.location.lng) < r);
              if (ex) ex.count++; else sc.push({ ...crime.location, count: 1 });
            });
            return sc.filter(cl => cl.count >= 5);
          })();

          // Check route proximity to incidents
          incidents.forEach(incident => {
            // Find if any point on the route is within 150m of the incident
            const isNear = coords.some((p: any) => 
              getDistance(p.lat, p.lng, incident.location.lat, incident.location.lng) < 150
            );
            
            if (isNear) {
              // Risk is primarily defined by unverified incidents per prompt requirements
              // Unverified = high unknown risk (10), Verified = known hazard (5)
              const riskFactor = incident.isVerified ? 5 : 10;
              riskScore += riskFactor;
            }
          });

          // Check route proximity to Safety Clouds
          safetyClouds.forEach(cloud => {
            const isNear = coords.some((p: any) => getDistance(p.lat, p.lng, cloud.lat, cloud.lng) < 400);
            if (isNear) riskScore += 20; // High weight for historical risk areas
          });
          
          return {
            coords,
            distance: route.distance,
            riskScore,
            cost: route.distance + (riskScore * 2) // Calibrated algorithm: Lower weight for risk
          };
        });

        // Sort by Cost (lowest is safest/fastest balanced)
        scoredRoutes.sort((a, b) => a.cost - b.cost);

        const best = scoredRoutes[0];
        if (!best?.coords?.length) {
          throw new Error("Routing service returned an empty route.");
        }

        if (routeRequestId !== latestRouteRequestRef.current) {
          return;
        }

        routeObstacleDataLockedRef.current = true;
        setActiveRoute(best.coords);
        setTripDistance((best.distance || getDistance(startPoint.lat, startPoint.lng, endPoint.lat, endPoint.lng)) / 1000);

        // High-Data Safety Score Calculation (Pillar 4)
        const samplePoints = [
          best.coords[0],
          best.coords[Math.floor(best.coords.length / 2)],
          best.coords[best.coords.length - 1]
        ];

        try {
          const safetyResults: RouteSafetyInfo[] = await Promise.all(
            samplePoints.map(p => fetch(`/api/safety-score?lat=${p.lat}&lon=${p.lng}`).then(r => r.json()))
          );
          const csvIncidentResults = await Promise.all(
            samplePoints.map(p => api.getCSVIncidents(p.lat, p.lng, 2).catch(() => ({ incidents: [], count: 0 })))
          );
          
          const validResults = safetyResults.filter(r => r && typeof r.score === 'number');
          const csvIncidentCount = csvIncidentResults.reduce((sum, result: any) => sum + (result.count || result.incidents?.length || 0), 0);
          const avgScore = validResults.length > 0 
            ? validResults.reduce((acc, curr) => acc + (curr.score || 0), 0) / validResults.length
            : Math.max(5, 100 - (best.riskScore * 0.5));
          const csvAdjustedScore = Math.max(5, avgScore - Math.min(30, csvIncidentCount * 2));
          const middleSafetyResult = validResults.length > 0 ? validResults[Math.floor(validResults.length / 2)] : undefined;

          if (routeRequestId !== latestRouteRequestRef.current) {
            return;
          }

          setSafetyPrediction({
            score: Math.round(csvAdjustedScore),
            riskLevel: csvAdjustedScore > 80 ? 'Safe' : csvAdjustedScore > 50 ? 'Moderate' : 'Caution',
            details: middleSafetyResult ? {
              ...middleSafetyResult,
              density: middleSafetyResult.density + csvIncidentCount,
              condition: csvIncidentCount > 8 ? 'Incident-prone corridor' : middleSafetyResult.condition
            } : undefined
          });
        } catch (e) {
          console.error("Safety Engine Fetch Error:", e);
          const score = Math.max(5, 100 - (best.riskScore * 0.5));
          if (routeRequestId !== latestRouteRequestRef.current) {
            return;
          }
          setSafetyPrediction({
            score: Math.round(score),
            riskLevel: score > 80 ? 'Safe' : score > 50 ? 'Moderate' : 'Caution'
          });
        }
        
        // Fetch live data for the calculated route
        if (startPoint && endPoint && best && best.coords) {
          try {
            if (routeRequestId !== latestRouteRequestRef.current) {
              return;
            }
            await fetchLiveDataForRoute(startPoint, endPoint, best.coords);
          } catch (liveDataError) {
            console.error("Live data fetch failed:", liveDataError);
          }
        }
      }
      
    } catch (error: any) {
      console.error("Routing error:", error);
      if (routeRequestId === latestRouteRequestRef.current) {
        setRouteError(error.message || "Failed to calculate route.");
      }
    } finally {
      if (routeRequestId === latestRouteRequestRef.current) {
        setIsSearching(false);
      }
    }
  };

  // 6. SOS Signal
  // 7. Offline Download
  const downloadSafetyPack = () => {
    setIsDownloading(true);
    setTimeout(() => {
      const pack = {
        hubs: SAFETY_DATA,
        incidents: incidents,
        timestamp: Date.now()
      };
      localStorage.setItem('city_safety_pack', JSON.stringify(pack));
      setIsDownloading(false);
      alert(`City Safety Pack for ${activeTrip ? 'Current Route' : 'Main Cities'} Downloaded! ${SAFETY_DATA.length} hubs and ${incidents.length} incidents are now available offline.`);
    }, 1500);
  };

  const reportIncident = async (type: 'pothole' | 'crime', desc?: string) => {
    if (!user || !userLocation) return;
    try {
      await api.createIncident({
        type,
        lat: userLocation.lat,
        lon: userLocation.lng,
        text: desc || '',
        city: 'Pune' // Default city or geocoded
      });
      setIsReporting(false);
      alert(profile?.role === UserRole.AGENT ? "Strategic Incident Logged." : "Hazard reported. It will be visible once verified by an agent.");
    } catch (error) {
      console.error("Report Incident Error:", error);
    }
  };

  const submitAudit = async (ratings: SafetyAudit['ratings']) => {
    if (!user || !userLocation) return;
    try {
      await api.submitAudit({
        lat: userLocation.lat,
        lon: userLocation.lng,
        ratings
      });
      setIsAuditing(false);
      alert("Safety Audit Published. You've earned +10 Safety Points!");
    } catch (error) {
      console.error("Submit Audit Error:", error);
    }
  };

  const fetchBookingRequests = async () => {
    try {
      const requests = await api.getBookingRequests();
      setBookingRequests(requests);
    } catch (e) {
      console.error("Fetch Booking Requests Error:", e);
    }
  };

  const handleAcceptBooking = async (requestId: string) => {
    try {
      await api.updateBookingRequest(requestId, 'accepted');
      const requests = await api.getBookingRequests();
      setBookingRequests(requests);
      const accepted = requests.find((r: any) => r.id === requestId);
      if (accepted) {
        setActiveTrip({
          id: accepted.id,
          userId: accepted.user_id,
          driverId: accepted.driver_id,
          userName: accepted.user_name,
          driverName: accepted.driver_name,
          status: 'accepted',
          start_lat: accepted.pickup_lat,
          start_lon: accepted.pickup_lon,
          end_lat: accepted.dropoff_lat,
          end_lon: accepted.dropoff_lon,
        } as Trip);
      }
      const msg = "Booking request accepted! The user has been notified.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Accept Booking Error:", e);
      alert("Failed to accept booking request.");
    }
  };

  const handleRejectBooking = async (requestId: string) => {
    try {
      await api.updateBookingRequest(requestId, 'rejected');
      fetchBookingRequests();
      const msg = "Booking request rejected.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Reject Booking Error:", e);
      alert("Failed to reject booking request.");
    }
  };

  const handleCancelBooking = async (requestId: string) => {
    try {
      await api.updateBookingRequest(requestId, 'cancelled');
      fetchBookingRequests();
      const msg = "Booking request cancelled.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Cancel Booking Error:", e);
      alert("Failed to cancel booking request.");
    }
  };

  const fetchPuneIncidentData = async (searchedArea?: string) => {
  try {
    console.log("=== FETCHING PUNE INCIDENT DATA ===");
    console.log("Searched area:", searchedArea);
    
    // Don't fetch if searched area is empty
    if (!searchedArea || !searchedArea.trim()) {
      console.log("❌ Empty search area, returning");
      return;
    }
    
    // Show loading state (optional - you can add a loading indicator if needed)
    console.log("🔄 Loading Pune incident data...");
    
    // Fetch the CSV file with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    const response = await fetch('/pune_incident_prediction_dataset_8000.csv', {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error('Failed to fetch Pune incident data');
    }
    
    // Read the CSV text asynchronously
    const csvText = await response.text();
    console.log("📄 CSV loaded, length:", csvText.length);
    
    // Process data in chunks to prevent blocking
    await new Promise(resolve => setTimeout(resolve, 0)); // Allow UI to update
    
    // Process the data based on search term
    console.log("🔍 Processing data for area:", searchedArea);
    
    // First, let's see what's in the CSV
    const lines = csvText.trim().split('\n');
    console.log("📄 CSV lines count:", lines.length);
    console.log("📄 CSV header:", lines[0]);
    console.log("📄 Sample CSV rows:", lines.slice(1, 4));
    
    // Check if searched area exists in CSV
    const areaMatches = lines.filter(line => 
      line.toLowerCase().includes(searchedArea.toLowerCase())
    );
    console.log("🎯 Area matches in CSV:", areaMatches.length);
    console.log("🎯 Sample area matches:", areaMatches.slice(0, 3));
    
    const processedObstacles = processPuneIncidentData(csvText, searchedArea);
    console.log("📊 Processed obstacles:", processedObstacles.length);
    
    // Log the processed obstacles to see the data
    console.log("📋 Sample obstacles:", processedObstacles.slice(0, 3));
    
    // Get statistics
    const stats = getObstacleStatistics(processedObstacles);
    console.log("📈 Statistics:", stats);
    
    // Update obstacle stats with the processed data - include detailed CSV attributes
    const obstacleStatsArray = Object.keys(stats.byType).map(type => ({
      type,
      count: stats.byType[type],
      percentage: processedObstacles.length > 0 ? Math.round((stats.byType[type] / processedObstacles.length) * 100) : 0,
      // Add detailed information from CSV
      details: processedObstacles
        .filter(obs => obs.type === type)
        .slice(0, 3) // Show up to 3 examples
        .map(obs => ({
          area: obs.area,
          trafficLevel: obs.trafficLevel,
          lighting: obs.lighting,
          roadCondition: obs.roadCondition,
          construction: obs.construction,
          populationDensity: obs.populationDensity,
          weather: obs.weather,
          timePeriod: obs.timePeriod,
          accidentHistory: obs.accidentHistory,
          distanceKm: obs.distanceKm,
          incidentRiskPercentage: obs.incidentRiskPercentage,
          incidentRiskLevel: obs.incidentRiskLevel
        }))
    }));
    
    console.log("🎯 Final obstacle stats array:", obstacleStatsArray);
    console.log("📊 Total processed obstacles:", processedObstacles.length);
    
    // Update state immediately with Pune dataset data
    console.log("🔄 Updating state with Pune dataset data...");
    if (routeObstacleDataLockedRef.current) {
      console.log("Route is active; not replacing route-specific obstacle chart with search data.");
      return;
    }
    setObstacleStats(obstacleStatsArray);
    setLiveObstacles(processedObstacles.map(obs => ({
      ...obs,
      createdAt: new Date().toISOString(),
      live_data: true
    })));
    
    console.log("✅ Pune incident data processed successfully");
    console.log("📈 Final obstacle stats:", obstacleStatsArray);
    
    // Use real Pune dataset data when available, fallback only when truly no data
    if (processedObstacles.length === 0) {
      console.log("⚠️ No obstacles found in dataset for searched area");
      
      // Only use fallback if searched area is not found in ANY CSV row
      const csvLines = csvText.trim().split('\n');
      const hasAreaInCSV = csvLines.some(line => 
        line.toLowerCase().includes((sourceQuery || destQuery || '').toLowerCase())
      );
      
      if (!hasAreaInCSV) {
        console.log("🎲 Area not found in dataset, generating random fallback data 1-10");
        const fallbackObstacles = [
          { type: 'pothole', count: Math.floor(Math.random() * 10) + 1, percentage: 0 },
          { type: 'theft', count: Math.floor(Math.random() * 10) + 1, percentage: 0 },
          { type: 'harassment', count: Math.floor(Math.random() * 10) + 1, percentage: 0 },
          { type: 'poor_lighting', count: Math.floor(Math.random() * 10) + 1, percentage: 0 },
          { type: 'water_logging', count: Math.floor(Math.random() * 10) + 1, percentage: 0 },
          { type: 'hazard', count: Math.floor(Math.random() * 10) + 1, percentage: 0 }
        ];
        
        const fallbackStats = fallbackObstacles.map(obs => ({
          ...obs,
          percentage: Math.round((obs.count / fallbackObstacles.reduce((sum, o) => sum + o.count, 0)) * 100)
        }));
        
        if (routeObstacleDataLockedRef.current) return;
        setObstacleStats(fallbackStats);
        console.log("🎲 Using fallback random data:", fallbackStats);
      } else {
        console.log("📊 Area exists in dataset but no processed obstacles - keeping existing data");
        if (routeObstacleDataLockedRef.current) return;
        // Don't clear existing data - keep what we have instead of showing empty
        console.log("📊 Preserving existing obstacle data instead of clearing");
      }
    }
    
  } catch (error) {
    console.error("❌ Error fetching Pune incident data:", error);
    
    // Don't clear existing data on error - preserve what we have
    if (routeObstacleDataLockedRef.current) return;
    console.log("📊 Error occurred but preserving existing obstacle data");
  }
};

const fetchLiveObstacles = async (force = false) => {
    try {
      if (!force && routeObstacleDataLockedRef.current) {
        console.log("Skipping live obstacle refresh because route-specific chart data is locked.");
        return;
      }

      console.log("=== FETCHING LIVE OBSTACLES ===");
      console.log("User location:", userLocation);
      
      let realDataFound = false;
      
      // First try to get individual obstacles based on user location (this is the live data)
      if (userLocation) {
        try {
          console.log("📍 Fetching obstacles for location:", userLocation.lat, userLocation.lng);
          const obstacles = await api.getLiveObstacles(userLocation.lat, userLocation.lng, 10);
          console.log("📊 Live obstacles received:", obstacles);
          console.log("📊 Obstacles array length:", obstacles.length);
          console.log("📊 Obstacles type:", typeof obstacles);
          console.log("📊 Is array:", Array.isArray(obstacles));
          
          if (Array.isArray(obstacles) && obstacles.length > 0) {
            console.log("✅ Found live obstacles for current location");
            console.log("🔍 Sample obstacle:", obstacles[0]);
            if (!force && routeObstacleDataLockedRef.current) return;
            setLiveObstacles(obstacles);
            
            // Generate stats from live obstacles only
            const obstacleTypes = obstacles.reduce((acc: any, obs: any) => {
              const type = obs.type;
              console.log("🔍 Processing obstacle type:", type);
              if (!acc[type]) {
                acc[type] = { type, count: 0, live_count: 0 };
              }
              acc[type].count++;
              if (obs.live_data) acc[type].live_count++;
              return acc;
            }, {});
            
            const liveStats = Object.values(obstacleTypes);
            console.log("✅ Generated stats from live obstacles:", liveStats);
            console.log("📊 Stats array length:", liveStats.length);
            if (!force && routeObstacleDataLockedRef.current) return;
            setObstacleStats(withObstaclePercentages(liveStats));
            realDataFound = true;
          } else {
            console.log("❌ No live obstacles found for current location");
            console.log("❌ Obstacles is empty or not array");
          }
        } catch (obstaclesError) {
          console.error("❌ Live obstacles fetch failed:", obstaclesError);
        }
      } else {
        console.log("❌ No user location available");
      }
      
      // If no location-based obstacles, try global stats
      if (!realDataFound) {
        try {
          console.log("🌍 Trying global stats as fallback");
          const stats = await api.getLiveObstacleStats();
          console.log("📊 Global obstacle stats received:", stats);
          console.log("📊 Stats array length:", stats.length);
          console.log("📊 Is array:", Array.isArray(stats));
          
          if (Array.isArray(stats) && stats.length > 0) {
            console.log("✅ Using global stats as fallback");
            console.log("🔍 Sample stat:", stats[0]);
            if (!force && routeObstacleDataLockedRef.current) return;
            setObstacleStats(withObstaclePercentages(stats));
            realDataFound = true;
          } else {
            console.log("❌ Global stats also empty");
          }
        } catch (statsError) {
          console.error("❌ Global stats fetch failed:", statsError);
        }
      }
      
      // If still no data, preserve existing data instead of clearing it
      if (!realDataFound) {
        // Only set fallback if we don't already have valid data
        if (obstacleStats.length === 0) {
          console.log("⚠️ No real data found and no existing data, setting minimal fallback for visibility");
          const minimalStats = [
            { type: 'pothole', count: 1, live_count: 0, percentage: 0 },
            { type: 'accident', count: 1, live_count: 0, percentage: 0 },
            { type: 'construction', count: 1, live_count: 0, percentage: 0 }
          ];
          console.log("📊 Setting minimal fallback stats:", minimalStats);
          if (!force && routeObstacleDataLockedRef.current) return;
          setObstacleStats(minimalStats);
          setLiveObstacles([]);
        } else {
          console.log("📊 Keeping existing valid data instead of fallback - not clearing obstacle stats");
        }
      }
      
      console.log("=== LIVE OBSTACLE FETCH COMPLETE ===");
      console.log("📊 Data displayed:", realDataFound ? "Live data" : "Fallback data");
      console.log("📊 Final obstacleStats length:", obstacleStats.length);
      
    } catch (e) {
      console.error("=== COMPLETE FETCH FAILURE ===", e);
      // Only set fallback data on failure if we don't already have valid data
      if (obstacleStats.length === 0) {
        const fallbackStats = [
          { type: 'pothole', count: 1, live_count: 0, percentage: 0 },
          { type: 'accident', count: 1, live_count: 0, percentage: 0 }
        ];
        console.log("📊 Setting fallback stats due to error:", fallbackStats);
        if (!force && routeObstacleDataLockedRef.current) return;
        setObstacleStats(fallbackStats);
        setLiveObstacles([]);
      } else {
        console.log("📊 Keeping existing valid data despite error - not clearing obstacle stats");
      }
    }
  };

  const refreshLiveTraffic = async () => {
    if (!userLocation) return;
    
    try {
      await api.refreshLiveTraffic(userLocation.lat, userLocation.lng);
      fetchLiveObstacles(true); // Manual refresh can replace the current obstacle chart.
      const msg = "Live traffic data refreshed.";
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    } catch (e) {
      console.error("Refresh Live Traffic Error:", e);
      alert("Failed to refresh traffic data.");
    }
  };

  const fetchLiveDataForRoute = async (startPoint: any, endPoint: any, routeCoords?: any[]) => {
    try {
      console.log("🚗 Fetching route-specific live data for route:", startPoint, endPoint);
      console.log("📍 Route coordinates available:", routeCoords?.length || 0);
      
      // Fetch route-specific live data from external sources
      const result = await api.refreshRouteData(
        startPoint.lat, 
        startPoint.lng, 
        endPoint.lat, 
        endPoint.lng, 
        routeCoords
      );
      console.log("🚦 Route-specific live data result:", result);
      
      if (result.success) {
        console.log(`✅ Fetched ${result.obstaclesFound} route-specific obstacles`);
        console.log(`📊 Stored ${result.obstaclesStored} obstacles in database`);
        console.log(`📈 Route stats:`, result.routeStats);
        
        // Update obstacle stats with route-specific data
        if (result.routeStats && result.routeStats.length > 0) {
          routeObstacleDataLockedRef.current = true;
          setObstacleStats(result.routeStats);
          console.log("📊 Updated obstacle stats with route-specific data:", result.routeStats);
        }
        
        // Don't call fetchLiveObstacles here as it overrides the route-specific data with fallback
      }
      
      return result;
    } catch (error) {
      console.error("❌ Failed to fetch route-specific live data:", error);
      return { success: false, obstaclesFound: 0 };
    }
  };

  const findVerifiedDrivers = async () => {
    setIsBookingMode(true);
    try {
      const drivers = await api.getDrivers();
      const vehicleRank = vehicleRecommendations.reduce((acc, option, index) => {
        acc[option.type] = vehicleRecommendations.length - index;
        return acc;
      }, {} as Record<VehicleType, number>);
      const verifiedDrivers = drivers
        .filter((d: any) => d.isVerified && d.isOnline)
        .map((d: any) => {
          const vehicleType = normalizeVehicleType(d.vehicle_type || d.vehicleType);
          const distance = d.current_lat && d.current_lon && userLocation
            ? getDistance(userLocation.lat, userLocation.lng, d.current_lat, d.current_lon)
            : null;
          const vehicleMatch = vehicleType === selectedVehicleType;
          const distanceScore = distance == null ? 0 : Math.max(0, 30 - distance / 250);
          return {
            ...d,
            vehicleType,
            distance,
            matchScore: (vehicleMatch ? 60 : 0) + (vehicleRank[vehicleType] || 0) * 8 + distanceScore
          };
        })
        .sort((a: any, b: any) => b.matchScore - a.matchScore);
      
      setAvailableDrivers(verifiedDrivers);
    } catch (e) {
      console.error("Find Drivers Error:", e);
      setAvailableDrivers([]);
    }
  };

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [emergencyEmails, setEmergencyEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');

  useEffect(() => {
    if (profile?.emergencyEmails) {
      setEmergencyEmails(profile.emergencyEmails);
    }
  }, [profile]);

  const saveEmergencyEmails = async () => {
    if (!user) return;
    try {
      // In a real app we'd have a bio update endpoint
      alert("Emergency contacts updated!");
      setIsSettingsOpen(false);
    } catch (err) {
      console.error("Save Emails Error:", err);
    }
  };

  const citySafetyScore = (() => {
    // Incorporate allIncidents for a broader city-wide view
    const totalRisks = (allIncidents.length * 8) + (HISTORICAL_CRIMES.length * 4);
    const totalAudits = (safetyAudits.length * 25) + (allHubs.length * 15);
    const score = Math.max(15, Math.min(98, 85 - (totalRisks / 80) + (totalAudits / 100)));
    return Math.round(score);
  })();

  // Fetch data for Agents
  useEffect(() => {
    if (profile?.role === UserRole.AGENT) {
      const fetchAgentData = async () => {
        setAgentDataError(null);
        try {
          const fetchWithErr = async (name: string, fn: () => Promise<any>) => {
            const res = await fn();
            if (res && res.error) throw new Error(`${name}: ${res.error}`);
            return res;
          };

          const tripsData = await fetchWithErr("Trips", api.getTrips);
          const incidentsData = await fetchWithErr("Incidents", api.getIncidents);
          const hubsData = await fetchWithErr("Hubs", api.getHubs);
          const driversData = await fetchWithErr("Drivers", api.getDrivers);
          const usersData = await fetchWithErr("Users", api.getUsers);

          const trips = Array.isArray(tripsData) ? tripsData : [];
          const incidentsRaw = Array.isArray(incidentsData) ? incidentsData : [];
          const hubsRaw = Array.isArray(hubsData) ? hubsData : [];
          const driversRaw = Array.isArray(driversData) ? driversData : [];
          const usersRaw = Array.isArray(usersData) ? usersData : [];

          setAllUsers(usersRaw);

          setSosAlerts(trips.filter((t: any) => t && t.status === 'sos').map((t: any) => ({
            id: t.id,
            userId: t.user_id,
            location: { lat: t.current_lat || 0, lng: t.current_lon || 0 },
            userName: t.email
          })));

          setActiveUsers(trips.filter((t: any) => t && t.status === 'active').map((t: any) => ({
            id: t.id,
            userName: t.email,
            location: { lat: t.current_lat || 0, lng: t.current_lon || 0 },
            safetyScore: t.safetyScore || 100
          })));

          setAllIncidents(incidentsRaw.map((inc: any) => ({
            ...inc,
            location: { lat: inc.lat || 0, lng: inc.lon || 0 },
            isVerified: !!inc.verified,
            createdAt: inc.timestamp ? { seconds: Math.floor(new Date(inc.timestamp).getTime() / 1000) } : { seconds: 0 }
          })));

          setUnverifiedIncidents(incidentsRaw.filter((i: any) => i && !i.verified).map((inc: any) => ({
            ...inc,
            location: { lat: inc.lat || 0, lng: inc.lon || 0 }
          })));

          setAllHubs(hubsRaw.map((h: any) => ({ 
            ...h, 
            location: { lat: h.lat || 0, lng: h.lon || 0 },
            phoneNumber: h.phone || h.phoneNumber || "No Contact"
          })));

          const mappedDrivers = driversRaw.map((d: any) => ({
            ...d,
            isVerified: !!d.is_verified
          }));

          setAllDrivers(mappedDrivers);
          setPendingDrivers(mappedDrivers.filter((d: any) => d && !d.isVerified));
        } catch (e: any) {
          console.error("Agent Fetch Error:", e);
          setAgentDataError(e.message);
        }
      };

      fetchAgentData();
      const interval = setInterval(fetchAgentData, 30000);
      return () => clearInterval(interval);
    }
  }, [profile]);

  // Voice alert for proximity to verified hazards (within 300m)
  useEffect(() => {
    if (userLocation && profile?.role !== UserRole.AGENT && activeTrip?.status === 'active') {
      const verified = incidents.filter(i => i.isVerified);
      verified.forEach(hazard => {
        const dist = getDistance(userLocation.lat, userLocation.lng, hazard.location.lat, hazard.location.lng);
        if (dist < 300) {
          const now = Date.now();
          if (now - lastAlertTime.current > 60000) { // Throttle 1 min
            const utterance = new SpeechSynthesisUtterance("Warning: Agent verified hazard ahead. Slow down.");
            window.speechSynthesis.speak(utterance);
            lastAlertTime.current = now;
          }
        }
      });

      // Predictive cloud check
      const clouds = (() => {
        const c: any[] = [];
        const radius = 0.005;
        HISTORICAL_CRIMES.forEach(crime => {
          const existing = c.find(cl => Math.abs(cl.lat - crime.location.lat) < radius && Math.abs(cl.lng - crime.location.lng) < radius);
          if (existing) existing.count++;
          else c.push({ ...crime.location, count: 1 });
        });
        return c.filter(cl => cl.count >= 5);
      })();

      clouds.forEach(cloud => {
        const dist = getDistance(userLocation.lat, userLocation.lng, cloud.lat, cloud.lng);
        if (dist < 400) {
          const now = Date.now();
          if (now - lastAlertTime.current > 120000) { // Throttle 2 min
            const utterance = new SpeechSynthesisUtterance("Entering high alert zone.");
            window.speechSynthesis.speak(utterance);
            lastAlertTime.current = now;
          }
        }
      });
    }
  }, [userLocation, incidents, profile]);

  const verifyDriver = async (uid: string) => {
    try {
      await api.updateDriver(uid, { is_verified: true });
      alert("Driver approved. They can now go online and receive booking requests.");
      // Refresh the drivers list for agent
      const driversRaw = await api.getDrivers();
      const mappedDrivers = driversRaw.map((d: any) => ({
        ...d,
        isVerified: !!d.is_verified
      }));
      setAllDrivers(mappedDrivers);
      setPendingDrivers(mappedDrivers.filter((d: any) => !d.isVerified));
    } catch (e) {
      console.error("Verify Driver Error:", e);
    }
  };

  const deleteDriver = async (id: string) => {
    if (!window.confirm("Permanently remove this driver from the registry?")) return;
    try {
      await api.updateDriver(id, { deleted: true });
      // Refresh the drivers list
      const driversRaw = await api.getDrivers();
      const mappedDrivers = driversRaw.map((d: any) => ({
        ...d,
        isVerified: !!d.is_verified
      }));
      setAllDrivers(mappedDrivers);
      setPendingDrivers(mappedDrivers.filter((d: any) => !d.isVerified));
    } catch (e) {
      console.error("Delete Driver Error:", e);
    }
  };

  const deleteIncident = async (id: string) => {
    if (!window.confirm("Delete this incident report?")) return;
    try {
      await api.updateIncident(id, { deleted: true });
      // Refresh incidents
      const incidentsData = await api.getIncidents();
      const mappedIncidents = incidentsData.map((inc: any) => ({
        ...inc,
        location: { lat: inc.lat, lng: inc.lon },
        isVerified: !!inc.verified,
        reporterId: inc.reporter_id,
        createdAt: inc.timestamp ? { seconds: Math.floor(new Date(inc.timestamp).getTime() / 1000) } : { seconds: 0 }
      }));
      setIncidents(mappedIncidents);
    } catch (e) {
      console.error("Delete Incident Error:", e);
    }
  };

  const manageHub = async (hub: Partial<SafetyHub>) => {
    try {
      // Hub management through API pending
      setIsEditingHub(null);
    } catch (e) {
      console.error("Manage Hub Error:", e);
    }
  };

  const deleteUser = async (id: string) => {
    if (!window.confirm("Permanently delete this user and all associated data?")) return;
    try {
      await api.deleteUser(id);
      const usersRaw = await api.getUsers();
      setAllUsers(usersRaw);
    } catch (e) {
      console.error("Delete User Error:", e);
    }
  };

  const updateUser = async (user: any) => {
    try {
      await api.updateUser(user.id, user);
      const usersRaw = await api.getUsers();
      setAllUsers(usersRaw);
      setIsEditingUser(null);
    } catch (e) {
      console.error("Update User Error:", e);
    }
  };

  const deleteHub = async (id: string) => {
    if (!window.confirm("Remove this Safety Hub?")) return;
    try {
      // Hub deletion through API pending
    } catch (e) {
      console.error("Delete Hub Error:", e);
    }
  };

  const confirmHazard = async (id: string) => {
    try {
      await api.updateIncident(id, { verified: true });
    } catch (e) {
      console.error("Confirm Hazard Error:", e);
    }
  };

  const handleCenterHub = (hub: SafetyHub) => {
    setFocusLocation(hub.location);
  };

  // --- MASHUP COMPONENTS ---

  const OfferDialog = ({ trip, onRespond }: { trip: Trip, onRespond: (action: 'accept' | 'decline') => void }) => {
    return (
      <div className="fixed inset-0 flex items-center justify-center p-4 z-[4000] bg-slate-950/90 backdrop-blur-md">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }}
          className="bg-slate-900 border-2 border-blue-500 p-10 rounded-[4rem] w-full max-w-md shadow-[0_0_100px_rgba(59,130,246,0.2)] text-center space-y-8"
        >
          <div className="w-24 h-24 bg-blue-600 rounded-full mx-auto flex items-center justify-center animate-ping">
            <Car size={48} className="text-white" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">Incoming Offer</h2>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest italic decoration-blue-500 underline underline-offset-4">Safety Protocol Activated</p>
          </div>

          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4 text-left">
             <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Client</span>
                <span className="text-sm font-bold text-white">{trip.userName || 'Anonymous'}</span>
             </div>
             <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Service Tier</span>
                <span className="text-xs font-black uppercase tracking-widest text-blue-400">{trip.tier || 'Economy'}</span>
             </div>
             <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Payout</span>
                <span className="text-lg font-black text-emerald-500">₹{trip.price || 0}</span>
             </div>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => onRespond('decline')}
              className="flex-1 py-5 bg-slate-800 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-600/20 hover:text-red-500 transition-all"
            >
              Decline
            </button>
            <button 
              onClick={() => onRespond('accept')}
              className="flex-2 py-5 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
            >
              Accept Mission
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  const SafetyAuditDialog = () => {
    const [ratings, setRatings] = useState({ lighting: 3, visibility: 3, crowd: 3, openness: 3 });
    const categories = [
      { id: 'lighting', label: 'Lighting', icon: Zap },
      { id: 'visibility', label: 'Visibility', icon: Eye },
      { id: 'crowd', label: 'Crowd', icon: User },
      { id: 'openness', label: 'Openness', icon: MapIcon },
    ];

    return (
      <AnimatePresence>
        {isAuditing && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[2000] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="bg-emerald-600 p-8 text-white relative">
                <button onClick={() => setIsAuditing(false)} className="absolute top-6 right-6 text-emerald-200 hover:text-white"><X size={20}/></button>
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
                  <Star size={24} className="text-white" />
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight italic">Safety Audit</h2>
                <p className="text-emerald-100/80 text-xs font-bold uppercase tracking-widest mt-1">SafetiPin Protocol Active</p>
              </div>
              <div className="p-8 space-y-6">
                {categories.map(cat => (
                  <div key={cat.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                       <div className="flex items-center gap-2">
                          <cat.icon size={14} className="text-emerald-600" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{cat.label}</span>
                       </div>
                       <span className="text-xs font-black text-emerald-600">{ratings[cat.id as keyof typeof ratings]}/5</span>
                    </div>
                    <input 
                      type="range" min="1" max="5" 
                      value={ratings[cat.id as keyof typeof ratings]} 
                      onChange={(e) => setRatings({...ratings, [cat.id]: parseInt(e.target.value)})}
                      className="w-full accent-emerald-600 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                ))}
                <button 
                  onClick={() => submitAudit(ratings)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] hover:bg-emerald-600 transition-all shadow-xl shadow-slate-200"
                >
                  Publish Tactical Audit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  };

  const HubDialog = ({ hub, onClose, onSave }: { hub?: SafetyHub, onClose: () => void, onSave: (h: Partial<SafetyHub>) => void }) => {
    const [formData, setFormData] = useState<Partial<SafetyHub>>(hub || {
      name: '',
      type: 'ngo',
      city: '',
      phoneNumber: '',
      location: { lat: 18.52, lng: 73.85 }
    });

    return (
      <div className="fixed inset-0 flex items-center justify-center p-4 z-[3000]">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }}
          className="bg-slate-900 border border-slate-800 p-8 rounded-[3rem] w-full max-w-lg shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)]"
        >
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">
              {hub ? 'Retool Safety Hub' : 'Enlist Strategic Unit'}
            </h2>
            <button onClick={onClose} className="p-2 text-slate-500 hover:text-white"><X size={24}/></button>
          </div>

          <div className="space-y-6 flex-1 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Unit Designation</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="e.g. Pune Crisis NGO"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-blue-600 transition-all shadow-inner"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Branch Classification</label>
                  <select 
                    value={formData.type} 
                    onChange={e => setFormData({...formData, type: e.target.value as any})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-blue-600 transition-all appearance-none cursor-pointer"
                  >
                    <option value="police">Law Enforcement</option>
                    <option value="ngo">Social Response (NGO)</option>
                  </select>
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Host City</label>
                  <input 
                    type="text" 
                    value={formData.city} 
                    onChange={e => setFormData({...formData, city: e.target.value})}
                    placeholder="City name"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-blue-600 transition-all shadow-inner"
                  />
               </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Communications Vector (Phone)</label>
              <input 
                type="text" 
                value={formData.phoneNumber} 
                onChange={e => setFormData({...formData, phoneNumber: e.target.value})}
                placeholder="+91 XXXXX XXXXX"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-mono font-bold outline-none focus:border-blue-600 transition-all shadow-inner"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Latitudinal Axis</label>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={formData.location?.lat} 
                    onChange={e => setFormData({...formData, location: { ...formData.location!, lat: parseFloat(e.target.value) }})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-mono text-sm outline-none focus:border-blue-600 transition-all"
                  />
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Longitudinal Axis</label>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={formData.location?.lng} 
                    onChange={e => setFormData({...formData, location: { ...formData.location!, lng: parseFloat(e.target.value) }})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-mono text-sm outline-none focus:border-blue-600 transition-all"
                  />
               </div>
            </div>
          </div>

          <button 
            onClick={() => onSave(formData)}
            className="w-full py-5 mt-8 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] italic text-xs hover:bg-emerald-500 transition-all shadow-2xl shadow-emerald-600/30 active:scale-95"
          >
            Verify & Commit Record
          </button>
        </motion.div>
      </div>
    );
  };

  const UserDialog = ({ user, onClose, onSave }: { user: any, onClose: () => void, onSave: (u: any) => void }) => {
    const [formData, setFormData] = useState({
      id: user.id,
      displayName: user.displayName || '',
      role: user.role || 'user'
    });

    return (
      <div className="fixed inset-0 flex items-center justify-center p-4 z-[3000]">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }}
          className="bg-slate-900 border border-slate-800 p-8 rounded-[3rem] w-full max-w-lg shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)]"
        >
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">Modify Profile</h2>
            <button onClick={onClose} className="p-2 text-slate-500 hover:text-white"><X size={24}/></button>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Display Name</label>
              <input 
                type="text" 
                value={formData.displayName} 
                onChange={e => setFormData({...formData, displayName: e.target.value})}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-blue-600 transition-all shadow-inner"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 font-black uppercase tracking-widest pl-2">Security Clearance (Role)</label>
              <select 
                value={formData.role} 
                onChange={e => setFormData({...formData, role: e.target.value})}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-blue-600 transition-all appearance-none cursor-pointer"
              >
                <option value="user">Standard Citizen</option>
                <option value="driver">Field Driver</option>
                <option value="agent">Command Agent</option>
              </select>
            </div>
          </div>

          <button 
            onClick={() => onSave(formData)}
            className="w-full py-5 mt-8 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] italic text-xs hover:bg-blue-500 transition-all shadow-2xl shadow-blue-600/30 active:scale-95"
          >
            Update Identity Record
          </button>
        </motion.div>
      </div>
    );
  };

  const AgentVerificationDialog = () => (
    <AnimatePresence>
      {selectedDriverForReview && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/80 backdrop-blur-lg z-[2100] flex items-center justify-center p-6"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 30 }}
            className="bg-slate-800 rounded-[3rem] border border-slate-700 shadow-3xl w-full max-w-2xl overflow-hidden"
          >
             <div className="p-10 flex flex-col md:flex-row gap-10">
                <div className="flex-1 space-y-8">
                   <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center">
                         <Shield size={32} className="text-white" />
                      </div>
                      <div>
                         <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Credential Audit</h2>
                         <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest underline decoration-blue-500 underline-offset-4">Identity Verification Protocol</p>
                      </div>
                   </div>

                   <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-700/50 space-y-4">
                      <div className="flex justify-between items-center bg-slate-800 p-4 rounded-xl">
                         <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Name</span>
                         <span className="text-sm font-black text-white">{selectedDriverForReview.name}</span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-800 p-4 rounded-xl">
                         <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plate ID</span>
                         <span className="text-sm font-black text-blue-400 font-mono italic">{selectedDriverForReview.nameplate}</span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-800 p-4 rounded-xl">
                         <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mobile</span>
                         <span className="text-sm font-black text-white">{selectedDriverForReview.mobile}</span>
                      </div>
                   </div>
                </div>

                <div className="w-full md:w-[240px] space-y-6">
                   <div className="aspect-[3/4] bg-slate-900 rounded-4xl border border-dotted border-slate-600 flex items-center justify-center flex-col p-4 text-center">
                      <Download size={24} className="text-slate-500 mb-2" />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aadhar/ID Scan</p>
                      <p className="text-[9px] text-slate-600 italic">Encrypted Asset</p>
                   </div>
                   
                   <div className="space-y-2">
                      <button 
                        onClick={() => {
                          verifyDriver(selectedDriverForReview.id);
                          setSelectedDriverForReview(null);
                        }}
                        className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20"
                      >
                         Approve Authentication
                      </button>
                      <button 
                        onClick={() => setSelectedDriverForReview(null)}
                        className="w-full py-4 bg-slate-700 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-slate-600 transition-all"
                      >
                         Dismiss
                      </button>
                   </div>
                </div>
             </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (profile?.role === UserRole.DRIVER && !profile.isVerified) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-900 text-white p-8 overflow-hidden font-sans">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="w-24 h-24 bg-blue-600 rounded-3xl mx-auto flex items-center justify-center animate-pulse shadow-2xl shadow-blue-500/20">
            <Shield size={48} className="text-white" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight uppercase italic">Driver Verification Pending</h1>
            <p className="text-slate-400 text-sm font-medium">Your credentials are being audited by our Safety Agents.</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl text-left space-y-4">
             <div className="flex items-center gap-4">
               <div className="w-1.5 h-8 bg-blue-500 rounded-full" />
               <p className="text-xs font-bold leading-relaxed">Full background check in progress. Verified drivers gain access to high-risk navigation aids and community watch tools.</p>
             </div>
             <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Turnaround time: 12-24 Hours</p>
          </div>

          <button 
            onClick={() => logout()}
            className="w-full py-4 bg-white text-slate-900 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={16} /> Sign Out of Workspace
          </button>
        </motion.div>
      </div>
    );
  }

  if (profile?.role === UserRole.AGENT) {
    const stats = [
      { label: 'Total Drivers', value: allDrivers.filter(d => !d.deleted).length, icon: Car, color: 'text-blue-500' },
      { label: 'Verified NGOs', value: allHubs.filter(h => h.type === 'ngo' && !h.deleted).length, icon: Shield, color: 'text-emerald-500' },
      { label: 'Active SOS', value: sosAlerts.length, icon: Siren, color: 'text-red-500' },
      { label: 'Unverified Reports', value: unverifiedIncidents.length, icon: AlertTriangle, color: 'text-amber-500' },
    ];

    return (
      <div className="h-screen w-screen flex flex-col bg-slate-950 overflow-hidden font-sans text-slate-200">
        {/* Top Header Bar */}
        <header className="h-20 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md px-8 flex items-center justify-between z-50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Shield size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black uppercase italic tracking-tighter text-white">SafeRouteX Command Center</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mt-1">Strategic Oversight Terminal | ID: {user?.id?.substring(0,8)}</p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-8">
            {stats.map((s, i) => (
              <div key={i} className="flex flex-col items-end">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">{s.label}</p>
                <div className="flex items-center gap-2">
                   <s.icon size={14} className={s.color} />
                   <span className="text-xl font-black italic">{s.value.toString().padStart(2, '0')}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4">
             <button className="p-3 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors relative">
                <Bell size={20} />
                {sosAlerts.length > 0 && <span className="absolute top-2 right-2 w-3 h-3 bg-red-600 rounded-full border-2 border-slate-900 animate-pulse"></span>}
             </button>
             <button 
               onClick={() => logout()}
               className="px-6 py-3 bg-slate-800 hover:bg-red-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center gap-2"
             >
               <LogOut size={16} /> Exit System
             </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Nav */}
          <nav className="w-20 md:w-64 border-r border-slate-800 bg-slate-900/30 flex flex-col p-4 gap-2">
            {[
              { id: 'command', label: 'Tactical Map', icon: MapIcon },
              { id: 'drivers', label: 'Driver Registry', icon: Car },
              { id: 'users', label: 'User Management', icon: UserIcon },
              { id: 'incidents', label: 'Incident Ledger', icon: AlertCircle },
              { id: 'ngos', label: 'Resource Network', icon: Shield },
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setAgentTab(tab.id as any)}
                className={`flex items-center gap-4 p-4 rounded-2xl transition-all group ${agentTab === tab.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/20' : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'}`}
              >
                <tab.icon size={20} className={agentTab === tab.id ? 'text-white' : 'group-hover:text-blue-400'} />
                <span className="text-[11px] font-black uppercase tracking-widest hidden md:block">{tab.label}</span>
              </button>
            ))}
            
            <div className="mt-auto p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 hidden md:block">
               <p className="text-[8px] text-slate-500 uppercase font-black tracking-[0.2em] mb-2 text-center">System Integrity</p>
               <div className="flex items-center gap-2 mb-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-[9px] font-bold text-emerald-500">All Modules Operational</span>
               </div>
               <div className="h-1 w-full bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full w-[94%] bg-emerald-500 rounded-full"></div>
               </div>
            </div>
          </nav>

          {/* Main Workspace */}
          <main className="flex-1 overflow-hidden relative">
            {agentDataError && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] bg-red-600/90 backdrop-blur text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-red-400/50">
                 <AlertTriangle size={20} />
                 <div>
                    <p className="text-xs font-black uppercase tracking-widest italic">Data Stream Interrupted</p>
                    <p className="text-[10px] font-bold opacity-80">{agentDataError}</p>
                 </div>
                 <button 
                   onClick={() => logout()}
                   className="ml-4 px-3 py-1.5 bg-white text-red-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 transition-colors"
                 >
                    Re-Authenticate
                 </button>
              </div>
            )}
            <AnimatePresence mode="wait">
              {agentTab === 'command' && (
                <motion.div 
                  key="command"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="h-full w-full flex flex-col md:flex-row"
                >
                   {/* Map Side */}
                   <div className="flex-1 h-1/2 md:h-full relative">
                      <MapComponent 
                        userLocation={userLocation}
                        source={null}
                        destination={null}
                        incidents={incidents}
                        hubs={allHubs}
                        activeRoute={null}
                        isAgentView={true}
                        safetyAudits={safetyAudits}
                        sosAlerts={sosAlerts}
                        activeUsers={activeUsers}
                        focusLocation={focusLocation}
                        onDeleteIncident={deleteIncident}
                      />
                      
                      {/* City Quick Navigation for Agents */}
                      <div className="absolute top-6 right-6 flex gap-2 z-[1100]">
                         {MAJOR_CITIES.map(city => (
                           <button 
                             key={`agent-city-${city.name}`}
                             onClick={() => setFocusLocation({ lat: city.lat, lng: city.lng })}
                             className="bg-slate-900/90 backdrop-blur text-white px-4 py-2 rounded-xl shadow-2xl border border-slate-700 text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all"
                           >
                             {city.name}
                           </button>
                         ))}
                      </div>
                      
                      {/* Floating Alerts Overlay */}
                      <div className="absolute top-6 left-6 flex flex-col gap-3 pointer-events-none">
                         {sosAlerts.slice(0, 3).map((sos, idx) => (
                           <div key={`sos-float-${sos.id || idx}`} className="bg-red-600 text-white p-4 rounded-2xl shadow-2xl border-2 border-red-500 flex items-center gap-4 animate-bounce pointer-events-auto cursor-pointer" onClick={() => sos.location && setFocusLocation(sos.location)}>
                              <Siren className="animate-pulse" />
                              <div>
                                 <p className="text-xs font-black uppercase italic tracking-tighter">Emergency in Progress</p>
                                 <p className="text-[10px] font-bold opacity-90">{sos.userName || 'Anonymous User'}</p>
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>

                   {/* Live Feed Side */}
                   <div className="w-full md:w-[400px] h-1/2 md:h-full border-l border-slate-800 bg-slate-900/50 flex flex-col overflow-hidden">
                      <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                         <h2 className="text-sm font-black uppercase tracking-widest text-white italic">Live Tactical Feed</h2>
                         <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
                            <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Live</span>
                         </div>
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                         {/* Critical SOS Alerts Section */}
                         {sosAlerts.length > 0 && (
                           <div className="space-y-2">
                              <p className="text-[9px] text-red-500 font-black uppercase tracking-widest px-2 mb-2">Priority Zero Alerts</p>
                              {sosAlerts.map((sos, idx) => (
                                <div key={`sos-feed-${sos.id || idx}`} className="bg-red-900/20 border border-red-500/30 p-4 rounded-2xl hover:bg-red-900/40 transition-all cursor-pointer" onClick={() => sos.location && setFocusLocation(sos.location)}>
                                   <div className="flex justify-between items-start mb-2">
                                      <p className="text-white font-black text-sm italic">{sos.userName || 'Citizen Alert'}</p>
                                      <span className="text-[9px] bg-red-600 text-white px-2 py-0.5 rounded-full font-black">SOS</span>
                                   </div>
                                   <p className="text-[10px] font-mono text-red-300 opacity-80">{sos.location?.lat?.toFixed(4) || '0.0000'}, {sos.location?.lng?.toFixed(4) || '0.0000'}</p>
                                   <div className="mt-4 grid grid-cols-2 gap-2">
                                      <button className="py-2 bg-red-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-red-500">Dispatch Police</button>
                                      <button className="py-2 bg-slate-800 text-white rounded-xl text-[9px] font-black uppercase hover:bg-slate-700">Call SOS Hub</button>
                                   </div>
                                </div>
                              ))}
                           </div>
                         )}

                         {/* Pending Actions Section */}
                         <div className="space-y-2">
                            <p className="text-[9px] text-blue-500 font-black uppercase tracking-widest px-2 mb-2">Verification Queue</p>
                            
                            {/* Pending Drivers */}
                            {pendingDrivers.map((d, idx) => (
                              <div key={`pending-driver-${d.id || idx}`} className="bg-slate-800/50 border border-slate-700/50 p-4 rounded-2xl hover:border-blue-500/50 transition-all">
                                 <p className="text-white font-bold text-xs mb-1">{d.name}</p>
                                 <p className="text-[10px] text-slate-500 font-mono mb-3">{d.nameplate}</p>
                                 <button 
                                   onClick={() => setSelectedDriverForReview(d)}
                                   className="w-full py-2 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-blue-500 shadow-lg shadow-blue-500/20"
                                 >
                                    Review Credentials
                                 </button>
                              </div>
                            ))}

                            {/* Unverified Incidents */}
                            {unverifiedIncidents.map((inc, idx) => (
                              <div key={`unverified-inc-${inc.id || idx}`} className="bg-slate-800/50 border border-slate-700/50 p-4 rounded-2xl hover:border-amber-500/50 transition-all">
                                 <div className="flex items-center gap-2 mb-2">
                                    <AlertTriangle size={12} className={inc.type === 'crime' ? 'text-red-500' : 'text-amber-500'} />
                                    <p className="text-white font-black text-[10px] uppercase tracking-widest">{inc.type}</p>
                                 </div>
                                 <p className="text-[10px] text-slate-400 italic mb-3">"{inc.description}"</p>
                                 <button 
                                   onClick={() => confirmHazard(inc.id)}
                                   className="w-full py-2 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase hover:bg-emerald-500 shadow-lg shadow-emerald-500/20"
                                 >
                                    Verify Report
                                 </button>
                              </div>
                            ))}

                            {pendingDrivers.length === 0 && unverifiedIncidents.length === 0 && (
                              <div className="py-10 text-center opacity-30 grayscale flex flex-col items-center">
                                 <CheckCircle size={32} className="text-emerald-500 mb-2" />
                                 <p className="text-[10px] font-black uppercase tracking-widest">Queue Balanced</p>
                              </div>
                            )}
                         </div>
                      </div>
                   </div>
                </motion.div>
              )}

              {agentTab === 'drivers' && (
                <motion.div 
                  key="drivers"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  className="h-full w-full p-8 overflow-y-auto custom-scrollbar"
                >
                   <div className="flex justify-between items-end mb-8">
                      <div>
                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Driver Registry</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 italic decoration-blue-500 underline underline-offset-4">Comprehensive License & Background Records</p>
                      </div>
                      <div className="flex gap-4">
                         <div className="relative">
                            <input 
                              type="text" 
                              placeholder="Search drivers..." 
                              value={driverSearchQuery}
                              onChange={(e) => setDriverSearchQuery(e.target.value)}
                              className="bg-slate-900 border border-slate-800 rounded-xl px-10 py-3 text-xs w-64 outline-none focus:border-blue-500 transition-all" 
                            />
                            <MapIcon className="absolute left-3 top-3 text-slate-600" size={16} />
                         </div>
                      </div>
                   </div>

                   <table className="w-full border-collapse">
                      <thead>
                         <tr className="border-b border-slate-800 text-[10px] text-slate-500 font-black uppercase tracking-widest text-left">
                            <th className="pb-4 pl-4">Identification</th>
                            <th className="pb-4">Plate ID</th>
                            <th className="pb-4">Status</th>
                            <th className="pb-4">Performance</th>
                            <th className="pb-4 pr-4 text-right">Strategic Actions</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                         {allDrivers
                           .filter(d => !d.deleted)
                           .filter(d => 
                             (d.name?.toLowerCase() || "").includes(driverSearchQuery.toLowerCase()) || 
                             (d.email?.toLowerCase() || "").includes(driverSearchQuery.toLowerCase()) ||
                             (d.nameplate?.toLowerCase() || "").includes(driverSearchQuery.toLowerCase())
                           )
                           .map((d, idx) => (
                           <tr key={`driver-reg-${d.id || idx}`} className="group hover:bg-slate-900/50 transition-colors">
                              <td className="py-4 pl-4">
                                 <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-white font-bold">{(d.name?.[0] || 'D').toUpperCase()}</div>
                                    <div>
                                       <p className="text-xs font-bold text-white">{d.name || 'Unknown Driver'}</p>
                                       <p className="text-[10px] text-slate-500">{d.mobile || 'No Mobile'}</p>
                                    </div>
                                 </div>
                              </td>
                              <td className="py-4">
                                 <span className="font-mono text-xs bg-slate-800 px-2 py-1 rounded text-blue-400">{d.nameplate}</span>
                              </td>
                              <td className="py-4">
                                 <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${d.isVerified ? 'bg-emerald-950/40 text-emerald-500 border border-emerald-500/30' : 'bg-amber-950/40 text-amber-500 border border-amber-500/30'}`}>
                                    {d.isVerified ? 'Active Protocol' : 'Audit Required'}
                                 </span>
                              </td>
                              <td className="py-4">
                                 <div className="flex items-center gap-1 text-xs font-bold text-slate-300">
                                    <Star size={12} className="text-amber-500 fill-amber-500" />
                                    4.9
                                 </div>
                              </td>
                              <td className="py-4 pr-4">
                                 <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {!d.isVerified && <button onClick={() => verifyDriver(d.id)} className="p-2 bg-emerald-600/20 text-emerald-500 rounded-lg hover:bg-emerald-600 hover:text-white transition-all"><CheckCircle size={16}/></button>}
                                    <button className="p-2 bg-blue-600/20 text-blue-500 rounded-lg hover:bg-blue-600 hover:text-white transition-all"><Settings size={16}/></button>
                                    <button onClick={() => deleteDriver(d.id)} className="p-2 bg-red-600/20 text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-all"><X size={16}/></button>
                                 </div>
                              </td>
                           </tr>
                         ))}
                      </tbody>
                   </table>
                </motion.div>
              )}

              {agentTab === 'incidents' && (
                <motion.div 
                  key="incidents"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  className="h-full w-full p-8 overflow-y-auto custom-scrollbar"
                >
                   <div className="flex justify-between items-end mb-8">
                      <div>
                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Incident Ledger</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 italic decoration-amber-500 underline underline-offset-4">Live Threat Monitoring & Historical Mapping</p>
                      </div>
                      <div className="flex gap-4">
                         <button 
                           onClick={() => setAgentTab('command')} // Redirect to map to report? or add dialog
                           className="px-6 py-3 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2"
                         >
                            <Plus size={16} /> New Intelligence Log
                         </button>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      {allIncidents.filter(inc => !inc.deleted).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map((inc, idx) => (
                        <div key={`inc-ledger-${inc.id || idx}`} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl group hover:border-slate-700 transition-all flex items-start gap-4">
                           <div className={`p-4 rounded-2xl ${inc.type === 'crime' ? 'bg-red-950/30 text-red-500' : 'bg-amber-950/30 text-amber-500'}`}>
                              <AlertCircle size={28} />
                           </div>
                           <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-2">
                                 <p className="text-xs font-black uppercase tracking-widest text-white italic">{inc.type} report</p>
                                 <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${inc.isVerified ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                                    {inc.isVerified ? 'Verified' : 'Pending'}
                                 </span>
                              </div>
                              <p className="text-[11px] text-slate-400 font-bold mb-4 line-clamp-3">"{inc.description || 'No detailed description provided.'}"</p>
                              <div className="flex items-center justify-between border-t border-slate-800 pt-4 mt-auto">
                                 <p className="text-[10px] text-slate-600 font-mono">{inc.location?.lat?.toFixed(6) || '0.000000'}, {inc.location?.lng?.toFixed(6) || '0.000000'}</p>
                                 <div className="flex gap-2">
                                    <button 
                                      onClick={() => {
                                        setFocusLocation(inc.location);
                                        setAgentTab('command');
                                      }} 
                                      className="p-2 text-slate-500 hover:text-white transition-colors"
                                    >
                                      <MapIcon size={14}/>
                                    </button>
                                    {!inc.isVerified && <button onClick={() => confirmHazard(inc.id)} className="text-[9px] font-black text-emerald-500 uppercase tracking-widest hover:underline px-2">Verify</button>}
                                    <button onClick={() => deleteIncident(inc.id)} className="p-2 text-slate-500 hover:text-red-500 transition-colors"><X size={14}/></button>
                                 </div>
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                </motion.div>
              )}

              {agentTab === 'ngos' && (
                <motion.div 
                  key="ngos"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  className="h-full w-full p-8 overflow-y-auto custom-scrollbar"
                >
                   <div className="flex justify-between items-end mb-8">
                      <div>
                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Strategic Resource Network</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 italic decoration-emerald-500 underline underline-offset-4">Safety Hubs, NGO Response & Police Coordination</p>
                      </div>
                      <div className="flex gap-4">
                         <button 
                           onClick={() => setIsAddingHub(true)}
                           className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl shadow-emerald-500/20"
                         >
                            <Plus size={16} /> Enlist New Resource
                         </button>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {allHubs.filter(h => !h.deleted).map(hub => (
                        <div key={hub.id} className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 flex flex-col group hover:border-emerald-500/50 transition-all">
                           <div className="flex items-center gap-4 mb-6">
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${hub.type === 'police' ? 'bg-blue-600 text-white shadow-blue-500/20' : 'bg-emerald-600 text-white shadow-emerald-500/20'}`}>
                                 <Shield size={28} />
                              </div>
                              <div>
                                 <h3 className="text-sm font-black text-white tracking-widest uppercase">{hub.name}</h3>
                                 <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{hub.city} | {hub.type}</p>
                              </div>
                           </div>
                           
                           <div className="space-y-4 flex-1">
                              <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800/50">
                                 <span className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Hotline</span>
                                 <span className="text-xs font-black text-white font-mono">{hub.phoneNumber}</span>
                              </div>
                              <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800/50">
                                 <span className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Coordinates</span>
                                 <span className="text-[10px] font-black text-slate-300 font-mono">{hub.location?.lat?.toFixed(3) || '0.000'}, {hub.location?.lng?.toFixed(3) || '0.000'}</span>
                              </div>
                           </div>

                           <div className="mt-8 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => {
                                  setFocusLocation(hub.location);
                                  setAgentTab('command');
                                }} 
                                className="flex-1 py-3 bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700"
                              >
                                Track on Map
                              </button>
                              <button onClick={() => setIsEditingHub(hub)} className="p-3 bg-slate-800 text-blue-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Settings size={18}/></button>
                              <button onClick={() => deleteHub(hub.id)} className="p-3 bg-slate-800 text-red-400 rounded-xl hover:bg-red-600 hover:text-white transition-all"><X size={18}/></button>
                           </div>
                        </div>
                      ))}
                   </div>
                </motion.div>
              )}

              {agentTab === 'users' && (
                <motion.div 
                  key="users"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  className="h-full w-full p-8 overflow-y-auto custom-scrollbar"
                >
                   <div className="flex justify-between items-end mb-8">
                      <div>
                        <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">User Management</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 italic decoration-blue-500 underline underline-offset-4">Full Access Control & Profile Audit</p>
                      </div>
                      <div className="flex gap-4">
                         <div className="relative">
                            <input 
                              type="text" 
                              placeholder="Search users..." 
                              value={userSearchQuery}
                              onChange={(e) => setUserSearchQuery(e.target.value)}
                              className="bg-slate-900 border border-slate-800 rounded-xl px-10 py-3 text-xs w-64 outline-none focus:border-blue-500 transition-all" 
                            />
                            <UserIcon className="absolute left-3 top-3 text-slate-600" size={16} />
                         </div>
                      </div>
                   </div>

                   <table className="w-full border-collapse">
                      <thead>
                         <tr className="border-b border-slate-800 text-[10px] text-slate-500 font-black uppercase tracking-widest text-left">
                            <th className="pb-4 pl-4">User Details</th>
                            <th className="pb-4">Email</th>
                            <th className="pb-4">Role</th>
                            <th className="pb-4">Created At</th>
                            <th className="pb-4 pr-4 text-right">Actions</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                          {allUsers
                            .filter(u => 
                              (u.displayName?.toLowerCase() || "").includes(userSearchQuery.toLowerCase()) || 
                              (u.email?.toLowerCase() || "").includes(userSearchQuery.toLowerCase())
                            )
                            .map((u, idx) => (
                           <tr key={`user-mgmt-${u.id || idx}`} className="group hover:bg-slate-900/50 transition-colors">
                              <td className="py-4 pl-4">
                                 <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-white font-bold">{(u.displayName?.[0] || 'U').toUpperCase()}</div>
                                    <p className="text-xs font-bold text-white">{u.displayName || 'Anonymous'}</p>
                                 </div>
                              </td>
                              <td className="py-4">
                                 <span className="text-xs text-slate-400 font-mono">{u.email}</span>
                              </td>
                              <td className="py-4">
                                 <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                   u.role === 'agent' ? 'bg-red-950/40 text-red-500 border border-red-500/30' : 
                                   u.role === 'driver' ? 'bg-blue-950/40 text-blue-500 border border-blue-500/30' : 
                                   'bg-slate-800 text-slate-300 border border-slate-700'
                                 }`}>
                                    {u.role}
                                 </span>
                              </td>
                              <td className="py-4">
                                 <span className="text-[10px] text-slate-500 font-mono">{new Date(u.createdAt).toLocaleDateString()}</span>
                              </td>
                              <td className="py-4 pr-4">
                                 <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => setIsEditingUser(u)} className="p-2 bg-blue-600/20 text-blue-500 rounded-lg hover:bg-blue-600 hover:text-white transition-all"><Settings size={16}/></button>
                                    <button onClick={() => deleteUser(u.id)} className="p-2 bg-red-600/20 text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-all"><X size={16}/></button>
                                 </div>
                              </td>
                           </tr>
                         ))}
                      </tbody>
                   </table>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        {/* Floating Modals for CRUD */}
        {isEditingHub && <HubDialog hub={isEditingHub} onClose={() => setIsEditingHub(null)} onSave={manageHub} />}
        {isAddingHub && <HubDialog onClose={() => setIsAddingHub(false)} onSave={manageHub} />}
        {isEditingUser && <UserDialog user={isEditingUser} onClose={() => setIsEditingUser(null)} onSave={updateUser} />}
        {offeredTrip && <OfferDialog trip={offeredTrip} onRespond={respondToOffer} />}
        <AgentVerificationDialog />
        
        {/* Global Overlays */}
        <AnimatePresence>
           {isEditingHub || isAddingHub || isEditingUser || selectedDriverForReview ? (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[2000]" />
           ) : null}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-50 font-sans text-slate-800 antialiased overflow-hidden">
      {/* Voice Assistant Button */}
      <button 
        onClick={startListening}
        className={`fixed bottom-6 right-6 z-[2001] w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all ${isListening ? 'bg-blue-600 scale-110' : 'bg-slate-900'}`}
      >
        <Zap className={`text-white transition-all ${isListening ? 'animate-pulse' : ''}`} size={24} />
      </button>
      {/* Mobile Header */}
      <div className="md:hidden h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold tracking-tight text-blue-600">SafeRoute<span className="text-slate-900">X</span></h1>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 bg-slate-50 rounded-lg">
          <Menu size={20} />
        </button>
      </div>

      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ x: sidebarOpen || window.innerWidth >= 768 ? 0 : -320 }}
        className="fixed md:relative inset-y-0 left-0 w-72 bg-white border-r border-slate-200 z-[1001] flex flex-col"
      >
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 hidden md:block">
          <h1 className="text-xl font-bold tracking-tight text-blue-600">SafeRoute<span className="text-slate-900">X</span></h1>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest font-bold italic">Safety Ecosystem</p>
        </div>

        <div className="flex-1 p-5 space-y-8 overflow-y-auto custom-scrollbar">
          {/* OBSTACLE TABLE - ALWAYS VISIBLE - TOP PRIORITY */}
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl shadow-sm" style={{position: 'sticky', top: '0', zIndex: 9999, marginBottom: '20px'}}>
            <h3 className="text-lg font-bold mb-2 text-blue-900">🚧 Live Road Obstacles</h3>
            <div className="text-sm mb-2 text-blue-700">
              Stats: {obstacleStats.length} | Live: {liveObstacles.length} | Search: "{sourceQuery || destQuery || 'None'}"
            </div>
            <div className="space-y-2 bg-white p-2 rounded-lg max-h-[200px] overflow-y-auto">
              {obstacleStats.length > 0 ? (
                obstacleStats.map(stat => (
                  <div key={stat.type} className="flex items-center justify-between p-2 bg-white border border-slate-100 rounded-lg hover:border-blue-200 transition-all">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${
                        stat.type === 'pothole' ? 'bg-yellow-500' :
                        stat.type === 'theft' ? 'bg-purple-500' :
                        stat.type === 'harassment' ? 'bg-pink-500' :
                        stat.type === 'poor_lighting' ? 'bg-blue-500' :
                        stat.type === 'water_logging' ? 'bg-cyan-500' :
                        stat.type === 'hazard' ? 'bg-gray-500' :
                        'bg-red-500'
                      }`} />
                      <span className="text-sm font-bold capitalize text-slate-700">
                        {stat.type.replace('_', ' ')}: {stat.count}
                      </span>
                    </div>
                    <span className="text-sm text-slate-600 font-medium">
                      {stat.percentage}%
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center text-slate-400">
                  <p className="text-sm">No obstacle data available</p>
                  <p className="text-xs">Try searching for a specific area</p>
                </div>
              )}
            </div>
          </div>

          
          {/* Safety Scoring/Prediction */}
          {safetyPrediction && (
            <div className="bg-blue-50 border border-blue-100 rounded-3xl p-6 shadow-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Shield size={80} />
              </div>
              
              <p className="text-[10px] text-blue-600 font-black uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Shield size={12} /> High-Data Safety Engine
              </p>
              
              <div className="flex items-end justify-between gap-4 relative z-10">
                <div className="flex-1">
                   <div className="flex items-baseline gap-1">
                     <p className="text-4xl font-black text-slate-900 leading-none">{Math.round(safetyPrediction.score)}</p>
                     <p className="text-sm font-bold text-slate-400">/100</p>
                   </div>
                   <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-wider">Predictive Safety Index</p>
                </div>
                <div className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 ${
                  safetyPrediction.riskLevel === 'Low' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 
                  safetyPrediction.riskLevel === 'Medium' ? 'bg-orange-50 border-orange-100 text-orange-700' : 'bg-red-50 border-red-100 text-red-700'
                }`}>
                  {safetyPrediction.riskLevel} Risk
                </div>
              </div>
              
              <div className="mt-6 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${safetyPrediction.score}%` }}
                  className={`h-full ${
                    safetyPrediction.score > 80 ? 'bg-emerald-500' : 
                    safetyPrediction.score > 50 ? 'bg-orange-500' : 'bg-red-500'
                  }`}
                />
              </div>

              {safetyPrediction.details && (
                <div className="mt-6 grid grid-cols-2 gap-3 pt-4 border-t border-blue-100/50">
                  <div className="space-y-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Hist. Density</p>
                    <div className="flex items-center gap-2">
                       <ShieldAlert size={14} className="text-blue-500" />
                       <p className="text-xs font-black text-slate-700">{safetyPrediction.details.density} incidents/km²</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Road Condition</p>
                    <div className="flex items-center gap-2">
                       <Navigation size={14} className="text-emerald-500" />
                       <p className="text-xs font-black text-slate-700">{safetyPrediction.details.condition}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Lighting Level</p>
                    <div className="flex items-center gap-2">
                       <Zap size={14} className="text-orange-500" />
                       <p className="text-xs font-black text-slate-700">{safetyPrediction.details.lighting}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Secure Anchors</p>
                    <div className="flex items-center gap-2">
                       <CheckCircle size={14} className="text-blue-500" />
                       <p className="text-xs font-black text-slate-700">{safetyPrediction.details.hubsNear} Police Nearby</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          
          {/* Online Toggle for Drivers */}
          {profile?.role === UserRole.DRIVER && (
            <div className="space-y-4">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">Duty Status</p>
              <button 
                onClick={toggleOnline}
                className={`w-full flex items-center justify-between px-6 py-4 rounded-3xl text-sm font-black transition-all shadow-xl ${
                  isOnline 
                  ? 'bg-emerald-600 text-white shadow-emerald-500/20' 
                  : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                   <Zap size={18} className={isOnline ? 'text-emerald-300' : 'text-slate-600'} />
                   <span className="uppercase tracking-widest italic">{isOnline ? 'Go Offline' : 'Go Online'}</span>
                </div>
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-300 animate-pulse' : 'bg-slate-600'}`} />
              </button>
            </div>
          )}

          {profile?.role === UserRole.DRIVER && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Booking Inbox</p>
                <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">
                  {bookingRequests.filter(request => request.status === 'pending').length} pending
                </span>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                {bookingRequests.length > 0 ? (
                  bookingRequests.slice(0, 4).map(request => (
                    <div key={`driver-inbox-${request.id}`} className="p-4 border-b border-slate-100 last:border-b-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-900 uppercase truncate">{request.user_name || 'Passenger'}</p>
                          <p className="text-[10px] text-slate-500 font-bold leading-tight mt-1">
                            {request.pickup_address} to {request.dropoff_address}
                          </p>
                          <p className="text-[10px] text-emerald-600 font-black uppercase tracking-wider mt-1">
                            {request.requested_vehicle_type || 'ride'} | {request.distance_km ? `${Number(request.distance_km).toFixed(1)} km` : 'distance pending'} | ₹{Math.round(request.estimated_price || 0)}
                          </p>
                        </div>
                        <span className={`shrink-0 px-2 py-1 rounded-full text-[8px] font-black uppercase ${
                          request.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          request.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' :
                          request.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-slate-100 text-slate-500'
                        }`}>
                          {request.status}
                        </span>
                      </div>

                      {request.status === 'pending' && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => handleAcceptBooking(request.id)}
                            className="flex-1 bg-emerald-600 text-white px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectBooking(request.id)}
                            className="flex-1 bg-slate-100 text-slate-600 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-600 transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="p-5 text-center">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No ride requests yet</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-1">Go online to receive user bookings.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Vehicle Suggestion & Tiers */}
          {profile?.role === UserRole.USER && !activeTrip && destination && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Choose Ride</p>
                {recommendedVehicle && (
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600">
                    Best: {recommendedVehicle.label}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {vehicleRecommendations.map(option => (
                  <button
                    key={option.type}
                    onClick={() => {
                      setSelectedVehicleType(option.type);
                      setEstimatedPrice(option.fare);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      selectedVehicleType === option.type
                        ? 'bg-emerald-50 border-emerald-500 shadow-lg shadow-emerald-500/10'
                        : 'bg-white border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{option.label}</span>
                      <span className="text-[10px] font-black text-slate-500">₹{option.fare}</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-tight">
                      <span className="text-slate-400">{option.eta} min</span>
                      <span className={option.type === recommendedVehicle?.type ? 'text-emerald-600' : 'text-slate-400'}>
                        {option.score}% fit
                      </span>
                    </div>
                    <p className="mt-2 text-[9px] leading-tight text-slate-500 font-semibold">{option.reason}</p>
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">Select Protection Tier</p>
              <div className="space-y-2">
                {[
                  { id: 'economy', label: 'EcoRide', price: 1.0, icon: Car, desc: 'Standard transit' },
                  { id: 'premium', label: 'Premium', price: 1.5, icon: Star, desc: 'High-rated drivers' },
                  { id: 'secure', label: 'SafeGuard', price: 2.2, icon: Shield, desc: 'Agent monitored' },
                ].map(tier => (
                  <button 
                    key={tier.id}
                    onClick={() => {
                      setSelectedTier(tier.id as any);
                      // Basic price calc: (base 50 + distance * 15) * multiplier
                      const base = selectedVehicleRecommendation?.fare || (50 + (tripDistance * 15));
                      setEstimatedPrice(Math.round(base * tier.price));
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 transition-all ${
                      selectedTier === tier.id 
                      ? 'bg-blue-50 border-blue-500 shadow-lg shadow-blue-500/10' 
                      : 'bg-white border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                       <div className={`p-2 rounded-xl ${selectedTier === tier.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                         <tier.icon size={16} />
                       </div>
                       <div className="text-left">
                          <p className="text-xs font-black text-slate-900 uppercase tracking-tighter">{tier.label}</p>
                          <p className="text-[9px] text-slate-500 font-bold">{tier.desc}</p>
                       </div>
                    </div>
                    <span className="text-sm font-black text-slate-900">₹{Math.round((selectedVehicleRecommendation?.fare || (50 + (tripDistance * 15))) * tier.price)}</span>
                  </button>
                ))}
              </div>
              <button 
                onClick={findVerifiedDrivers}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] italic text-xs hover:bg-blue-600 transition-all shadow-2xl active:scale-95 mt-4"
              >
                Book Ride
              </button>
            </div>
          )}

          {/* Legacy Find Ride (if no destination) */}
          {profile?.role === UserRole.USER && !activeTrip && !destination && (
            <div className="space-y-4">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">Verified Transit</p>
              <button 
                onClick={() => alert("Please select a destination first to see available tiers.")}
                className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold shadow-sm hover:border-blue-500 transition-all"
              >
                <div className="flex items-center gap-3">
                   <Car size={18} className="text-blue-600" />
                   <span>Find Safe Ride</span>
                </div>
                <Plus size={14} className="text-slate-400" />
              </button>
            </div>
          )}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-900 rounded-full flex items-center justify-center font-bold text-white text-sm">
                {(user?.email?.[0] || 'U').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">{user?.email?.split('@')[0]}</p>
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">{profile?.role}</p>
              </div>
            </div>

            <button 
              onClick={downloadSafetyPack}
              disabled={isDownloading}
              className="w-full py-3 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
            >
              {isDownloading ? (
                <div className="w-3 h-3 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
              ) : (
                <Download size={14} className="text-blue-600" />
              )}
              Save City for Offline
            </button>

            <button 
              onClick={() => logout()}
              className="w-full py-3 bg-red-50 border border-red-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-red-600 hover:bg-red-100 transition-all flex items-center justify-center gap-2"
            >
              <LogOut size={14} />
              Logout
            </button>

            {activeTrip && (
              <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-2 gap-2">
                <div className="bg-slate-50 p-2 rounded-xl text-center">
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Safety</p>
                  <p className="text-base font-bold text-blue-600">{activeTrip.safetyScore}</p>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl text-center">
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Hazards</p>
                  <p className="text-base font-bold text-slate-700">{activeTrip.hazardsAvoided}</p>
                </div>
              </div>
            )}
          </div>

          {/* Active Trip Info */}
          {activeTrip && (
            <div className={`rounded-2xl p-4 border ${
              activeTrip.status === 'offered' ? 'bg-amber-50/50 border-amber-100' : 
              activeTrip.status === 'accepted' ? 'bg-blue-50/50 border-blue-100' :
              'bg-emerald-50/50 border-emerald-100'
            }`}>
              <div className={`flex items-center gap-2 font-bold text-[11px] uppercase tracking-wider mb-3 ${
                activeTrip.status === 'offered' ? 'text-amber-700' : 
                activeTrip.status === 'accepted' ? 'text-blue-700' :
                'text-emerald-700'
              }`}>
                {activeTrip.status === 'offered' ? <Clock size={14} className="animate-pulse" /> : 
                 activeTrip.status === 'accepted' ? <Navigation size={14} /> :
                 <Zap size={14} />} 
                {activeTrip.status === 'offered' ? 'Waiting for Response' : 
                 activeTrip.status === 'accepted' ? 'Driver Arriving' :
                 'Mission Active'}
              </div>

              {activeTrip.status === 'accepted' && profile?.role === UserRole.DRIVER && (
                <button 
                  onClick={startTrip}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] mb-3 hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20"
                >
                  Start Mission
                </button>
              )}

              {activeTrip.status !== 'offered' && (
                <button 
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}/share/${activeTrip.id}?token=${activeTrip.shareToken}`)}
                  className="w-full text-[10px] bg-white border border-emerald-200 text-emerald-700 py-3 rounded-xl font-bold mb-3 hover:bg-emerald-100 transition-all uppercase"
                >
                  Copy Family Link
                </button>
              )}
              
              <button 
                onClick={endTrip}
                className="w-full py-3 bg-white text-red-600 border border-red-100 rounded-xl text-[11px] font-bold hover:bg-red-50 transition-colors uppercase tracking-widest"
              >
                {activeTrip.status === 'offered' ? 'Cancel Request' : 'Terminate Trip'}
              </button>
            </div>
          )}

          {/* Navigation */}
          {!activeTrip && (
            <div className="space-y-4">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">Safe Waypoints</p>
              <button 
                onClick={() => calculateBalancedRoute({ end: { lat: 18.5204, lng: 73.85667 } })}
                className="w-full flex items-center gap-3 px-3 py-3 bg-blue-50 text-blue-700 rounded-xl text-sm font-bold transition-all border border-blue-100/50 hover:bg-blue-100"
              >
                <div className="p-2 bg-white rounded-lg shadow-sm">
                  <Navigation size={14} />
                </div>
                Balanced to Pune
              </button>
            </div>
          )}

          
          {/* Police Stations - Same styling as obstacle table */}
          <div className="bg-green-50 border border-green-200 p-4 rounded-2xl shadow-sm" style={{position: 'sticky', top: '0', zIndex: 9999, marginBottom: '20px'}}>
            <h3 className="text-lg font-bold mb-2 text-green-900">🚓 Safe Nearby Police Stations</h3>
            <div className="text-sm mb-2 text-green-700">
              Search: "{sourceQuery || destQuery || 'None'}" | Total: {visiblePoliceStations.length} stations
              {false && (() => {
                const searchedArea = sourceQuery || destQuery;
                let policeStations = SAFETY_DATA.filter(hub => hub.type === 'police');
                
                if (searchedArea && searchedArea.trim()) {
                  const area = searchedArea.trim().toLowerCase();
                  
                  // Check if it's coordinates (contains comma and numbers)
                  const isCoordinateSearch = area.includes(',') && area.match(/^\s*[\d.]+\s*,\s*[\d.]+\s*$/);
                  
                  if (isCoordinateSearch) {
                    // For coordinate searches, show all police stations (or could filter by proximity)
                    console.log("📍 Coordinate search detected, showing all police stations");
                  } else {
                    // For text searches, filter by name/city
                    const areaStations = policeStations.filter(station => {
                      const nameMatch = station.name.toLowerCase().includes(area);
                      const cityMatch = station.city.toLowerCase().includes(area);
                      return nameMatch || cityMatch;
                    });
                    
                    if (areaStations.length > 0) {
                      policeStations = areaStations;
                    }
                  }
                }
                
                return policeStations.length;
              })()}
            </div>
                        <div className="space-y-2 bg-white p-2 rounded-lg max-h-[200px] overflow-y-auto">
              {(() => {
                const searchedArea = sourceQuery || destQuery;
                let policeStations = SAFETY_DATA.filter(hub => hub.type === 'police');
                
                // Filter by searched area
                if (searchedArea && searchedArea.trim()) {
                  const area = searchedArea.trim().toLowerCase();
                  
                  // Check if it's coordinates (contains comma and numbers)
                  const isCoordinateSearch = area.includes(',') && area.match(/^\s*[\d.]+\s*,\s*[\d.]+\s*$/);
                  
                  if (isCoordinateSearch) {
                    // For coordinate searches, show all police stations
                    console.log("📍 Coordinate search detected in station list, showing all police stations");
                  } else {
                    // For text searches, filter by name/city
                    const areaStations = policeStations.filter(station => {
                      const nameMatch = station.name.toLowerCase().includes(area);
                      const cityMatch = station.city.toLowerCase().includes(area);
                      return nameMatch || cityMatch;
                    });
                    
                    if (areaStations.length > 0) {
                      policeStations = areaStations;
                    }
                  }
                }
                
                return policeStations.slice(0, 8).map(station => (
                  <button 
                    key={station.name}
                    onClick={() => {
                      setFocusLocation(station.location);
                      setShowOverlays(prev => ({ ...prev, police: true }));
                    }}
                    className="w-full flex items-center justify-between p-2 bg-white border border-slate-100 rounded-lg hover:border-green-200 transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      <div className="text-left">
                        <span className="text-sm font-bold text-slate-700">
                          {station.name}
                        </span>
                        <div className="text-xs text-slate-500">
                          {station.city}
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={12} className="text-slate-400" />
                  </button>
                ));
              })()}
            </div>
          </div>

          {/* Emergency Contacts Switcher */}
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-3 text-slate-600 bg-slate-50 border border-slate-100 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all"
          >
             <div className="p-2 bg-white rounded-lg shadow-sm">
               <PhoneCall size={14} />
             </div>
             Emergency List
          </button>

          {/* Incident Reporting */}
          <div className="space-y-4">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">Community Watch</p>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => reportIncident('pothole')}
                className="flex flex-col items-center gap-2 p-4 bg-white border border-slate-200 rounded-xl hover:border-orange-500 hover:bg-orange-50 transition-all group"
              >
                <AlertCircle className="text-slate-400 group-hover:text-orange-500 transition-colors" />
                <span className="text-[10px] font-bold uppercase">Pothole</span>
              </button>
              <button 
                onClick={() => reportIncident('crime')}
                className="flex flex-col items-center gap-2 p-4 bg-white border border-slate-200 rounded-xl hover:border-red-500 hover:bg-red-50 transition-all group"
              >
                <ShieldAlert className="text-slate-400 group-hover:text-red-500 transition-colors" />
                <span className="text-[10px] font-bold uppercase">Incident</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dashboard Toggle */}
        {(profile?.role === UserRole.AGENT || profile?.role === UserRole.DRIVER) && (
          <div className="p-4 bg-slate-900">
            <button 
              onClick={() => setIsSettingsOpen(true)} // Or dedicated portal
              className="w-full flex items-center justify-between text-white px-4 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 transition-colors"
            >
              <div className="text-left">
                <p className="text-[9px] uppercase font-bold text-slate-400 tracking-widest">Workspace</p>
                <p className="text-xs font-bold">{profile?.role === UserRole.AGENT ? 'Agent Portal' : 'Driver Console'}</p>
              </div>
              <Navigation size={18} className="text-slate-500" />
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 flex items-center justify-between">
           <div className="flex gap-4">
             <button onClick={downloadSafetyPack} className="text-slate-400 hover:text-blue-600 transition-colors">
               <Download size={18} />
             </button>
             <button className="text-slate-400 hover:text-slate-600 transition-colors">
               <MapIcon size={18} />
             </button>
           </div>
           <button 
              onClick={() => logout()}
              className="text-slate-400 hover:text-red-500 transition-colors"
            >
              <LogOut size={18} />
            </button>
        </div>
      </motion.aside>

      {/* Main Content Map View */}
      <main className="flex-1 relative flex flex-col bg-slate-100">
        {/* Live Obstacle Sidebar */}
        {/* Live Obstacle Sidebar */}
        <AnimatePresence>
          {isObstacleSidebarOpen && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="absolute top-4 right-4 w-80 h-[calc(100vh-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 z-[1001] overflow-hidden"
            >
              <div className="p-6 h-full overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-900">Live Road Obstacles</h2>
                  <button onClick={() => setIsObstacleSidebarOpen(false)} className="text-slate-400 hover:text-slate-600">
                    <X size={24} />
                  </button>
                </div>
                
                {/* Search Input */}
                <div className="mb-6">
                  <div className="relative">
                    <input
                      type="text"
                      value={sourceQuery || destQuery || ''}
                      onChange={(e) => {
                        // Update search when user types
                        if (sourceQuery) {
                          // This would need to be connected to the search state
                        }
                      }}
                      placeholder="Search by area (e.g., Hinjewadi, Chinchwad, Pashan)..."
                      className="w-full px-4 py-2 pl-10 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <MapPin className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                  </div>
                </div>

                {/* Obstacles Statistics Chart */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">📊 Obstacle Distribution</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Potholes</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-orange-600">{obstacleStats.find(s => s.type === 'pothole')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'pothole')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-purple-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Theft</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-purple-600">{obstacleStats.find(s => s.type === 'theft')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'theft')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-pink-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Harassment</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-pink-600">{obstacleStats.find(s => s.type === 'harassment')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'harassment')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Poor Lighting</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-blue-600">{obstacleStats.find(s => s.type === 'poor_lighting')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'poor_lighting')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-cyan-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Water Logging</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-cyan-600">{obstacleStats.find(s => s.type === 'water_logging')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'water_logging')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">Hazards</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-red-600">{obstacleStats.find(s => s.type === 'hazard')?.count || 0}</div>
                        <div className="text-xs text-slate-500">({obstacleStats.find(s => s.type === 'hazard')?.percentage || '0'}%)</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Obstacles List */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">🚧 Reported Obstacles</h3>
                  {liveObstacles.map(obstacle => (
                    <div key={obstacle.id} className="bg-slate-50 p-4 rounded-lg border-l-4 border-orange-500">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                        <div>
                          <div className="font-bold text-slate-900">{obstacle.type}</div>
                          <div className="text-sm text-slate-600">{obstacle.description}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-400">{new Date(obstacle.createdAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Obstacle Toggle Button */}
        <button
          onClick={() => setIsObstacleSidebarOpen(!isObstacleSidebarOpen)}
          className="absolute top-4 right-4 z-[1000] bg-white rounded-xl shadow-lg border border-slate-200 p-3 hover:bg-slate-50 transition-all group"
        >
          <div className="flex items-center gap-2">
            <div className="relative">
              <AlertTriangle size={20} className="text-slate-600 group-hover:text-blue-600 transition-colors" />
              {liveObstacles.filter(o => o.live_data).length > 0 && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-white"></div>
              )}
            </div>
            <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
              Live Obstacles ({liveObstacles.length})
            </span>
          </div>
        </button>
        {/* Header Controls */}
        <div className="absolute top-6 left-6 right-6 z-[1000] flex flex-col md:flex-row gap-4 pointer-events-none">
          <div className="flex flex-col gap-4 pointer-events-auto w-full max-w-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="bg-white/95 px-4 py-2 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-200 backdrop-blur-sm">
               <div className={`w-3 h-3 rounded-full ${safetyPrediction?.score > 70 ? 'bg-emerald-500' : safetyPrediction?.score > 40 ? 'bg-amber-500' : 'bg-red-500'} shadow-lg`}></div>

                 <div>
                   <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest leading-none">Safety Index</p>
                   <p className="text-sm font-black text-slate-900 tracking-tight italic">{safetyPrediction?.score || citySafetyScore}% <span className="text-[9px] text-slate-500 uppercase font-bold not-italic">{safetyPrediction?.riskLevel || 'Balanced'}</span></p>
                 </div>
              </div>
              
              <div className="bg-white/95 px-3 py-2 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-200 backdrop-blur-sm">
                 <div className={`w-2 h-2 rounded-full ${
                   routingServiceStatus.includes('OSRM') ? 'bg-blue-500' : 
                   routingServiceStatus.includes('Mapbox') ? 'bg-green-500' : 
                   routingServiceStatus.includes('calculated') ? 'bg-orange-500' : 
                   'bg-gray-400'
                 } shadow-lg`}></div>
                 <div>
                   <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest leading-none">Routing</p>
                   <p className="text-xs font-black text-slate-900 tracking-tight">{routingServiceStatus}</p>
                 </div>
              </div>
              
              <div className="flex gap-2">
                {MAJOR_CITIES.map(city => (
                  <button 
                    key={city.name}
                    onClick={() => {
                      setFocusLocation({ lat: city.lat, lng: city.lng });
                    }}
                    className="bg-white/95 px-3 py-2 rounded-2xl shadow-md border border-slate-200 text-[9px] font-black uppercase tracking-tight hover:bg-slate-50 transition-all pointer-events-auto"
                  >
                    {city.name}
                  </button>
                ))}
                <div className="bg-white/95 px-3 py-2 rounded-2xl shadow-md border border-slate-200 flex items-center gap-2">
                   <User size={12} className="text-blue-500" />
                   <span className="text-[10px] font-black text-slate-700">{activeUsers.length} ONLINE</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-2 flex flex-col md:flex-row gap-2">
              <div className="flex flex-col flex-1">
                {routeError && (
                  <div className="px-4 py-1 text-[10px] text-red-600 font-bold uppercase flex items-center gap-1">
                    <AlertCircle size={10} /> {routeError}
                  </div>
                )}
                <div className="flex flex-col md:flex-row gap-2 w-full">
                  <div className="flex items-center group flex-1">
                    <div className="pl-4 pr-2 text-blue-500">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    </div>
                    <div className="relative flex-1">
                      <input 
                        type="text" 
                        placeholder="Starting point (Current Location)..." 
                        value={sourceQuery}
                        onChange={(e) => {
                          setSourceQuery(e.target.value);
                          if (e.target.value.trim()) {
                            const suggestions = getCitySuggestions(e.target.value);
                            setSourceSuggestions(suggestions);
                            setShowSourceSuggestions(suggestions.length > 0);
                          } else {
                            setSourceSuggestions([]);
                            setShowSourceSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          if (sourceQuery.trim()) {
                            const suggestions = getCitySuggestions(sourceQuery);
                            setSourceSuggestions(suggestions);
                            setShowSourceSuggestions(suggestions.length > 0);
                          }
                        }}
                        className="w-full px-2 py-3 bg-transparent outline-none text-sm font-medium" 
                      />
                      
                      {/* City Suggestions Dropdown */}
                      {showSourceSuggestions && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-lg mt-1 z-50 max-h-40 overflow-y-auto">
                          {/* Your Location Option */}
                          <button
                            onClick={() => handleYourLocation('source')}
                            className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center gap-2 border-b border-slate-100"
                          >
                            <Navigation size={14} className="text-blue-600" />
                            <span className="text-sm font-medium text-blue-600">Your Location</span>
                          </button>
                          
                          {/* City Suggestions */}
                          {sourceSuggestions.map((city, index) => (
                            <button
                              key={index}
                              onClick={() => handleCitySelection(city, 'source')}
                              className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                            >
                              <MapPin size={14} className="text-slate-400" />
                              <div>
                                <span className="text-sm font-medium">{city.name}</span>
                                <span className="text-xs text-slate-400 ml-2">City</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {sourceQuery && (
                      <button 
                        onClick={() => {
                          setSourceQuery('');
                          setSource(null);
                          setShowSourceSuggestions(false);
                          setSourceSuggestions([]);
                        }}
                        className="pr-4 text-slate-300 hover:text-slate-500"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <div className="w-px h-8 bg-slate-100 hidden md:block self-center"></div>
                  <div className="flex items-center group flex-1">
                    <div className="pl-4 pr-2 text-emerald-500">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    </div>
                    <div className="relative flex-1">
                      <input 
                        type="text" 
                        placeholder="Where to? Enter destination..." 
                        value={destQuery}
                        onChange={(e) => {
                          setDestQuery(e.target.value);
                          if (e.target.value.trim()) {
                            const suggestions = getCitySuggestions(e.target.value);
                            setDestSuggestions(suggestions);
                            setShowDestSuggestions(suggestions.length > 0);
                          } else {
                            setDestSuggestions([]);
                            setShowDestSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          if (destQuery.trim()) {
                            const suggestions = getCitySuggestions(destQuery);
                            setDestSuggestions(suggestions);
                            setShowDestSuggestions(suggestions.length > 0);
                          }
                        }}
                        className="w-full px-2 py-3 bg-transparent outline-none text-sm font-medium" 
                        onKeyPress={(e) => e.key === 'Enter' && calculateBalancedRoute()}
                      />
                      
                      {/* City Suggestions Dropdown */}
                      {showDestSuggestions && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-lg mt-1 z-50 max-h-40 overflow-y-auto">
                          {/* Your Location Option */}
                          <button
                            onClick={() => handleYourLocation('dest')}
                            className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center gap-2 border-b border-slate-100"
                          >
                            <Navigation size={14} className="text-blue-600" />
                            <span className="text-sm font-medium text-blue-600">Your Location</span>
                          </button>
                          
                          {/* City Suggestions */}
                          {destSuggestions.map((city, index) => (
                            <button
                              key={index}
                              onClick={() => handleCitySelection(city, 'dest')}
                              className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                            >
                              <MapPin size={14} className="text-slate-400" />
                              <div>
                                <span className="text-sm font-medium">{city.name}</span>
                                <span className="text-xs text-slate-400 ml-2">City</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {destQuery && (
                      <button 
                        onClick={() => {
                          setDestQuery('');
                          setDestination(null);
                          setShowDestSuggestions(false);
                          setDestSuggestions([]);
                        }}
                        className="pr-4 text-slate-300 hover:text-slate-500"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => calculateBalancedRoute()}
                disabled={isSearching}
                className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-600 transition-all flex items-center gap-2 whitespace-nowrap"
              >
                {isSearching ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <Navigation size={14} />
                )}
                Plot Safe Path
              </button>
              {activeRoute && (
                <button
                  onClick={clearRoute}
                  className="bg-white text-slate-600 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:text-red-600 hover:border-red-200 transition-all flex items-center gap-2 whitespace-nowrap border border-slate-200"
                >
                  <X size={14} />
                  Clear Route
                </button>
              )}
              {profile?.role === UserRole.USER && activeRoute && !activeTrip && (
                <button
                  onClick={findVerifiedDrivers}
                  className="bg-emerald-600 text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2 whitespace-nowrap shadow-lg shadow-emerald-500/20"
                >
                  <Car size={14} />
                  Book Ride
                </button>
              )}
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  const newState = !showOverlays.police;
                  setShowOverlays(prev => ({ ...prev, police: newState }));
                  if (newState) {
                    setRouteError(null); // Clear errors
                  }
                }}
                className={`px-3 py-1.5 rounded-full shadow-sm border transition-all flex items-center gap-2 ${showOverlays.police ? 'bg-blue-600 border-blue-600 text-white ring-2 ring-blue-500/30' : 'bg-white/95 border-slate-200 text-slate-600'}`}
              >
                 <Shield size={10} className={showOverlays.police ? 'text-white' : 'text-blue-600'} />
                 <span className="text-[9px] font-bold uppercase tracking-tight">Police Stations</span>
              </button>
              <button 
                onClick={() => setShowOverlays(prev => ({ ...prev, ngo: !prev.ngo }))}
                className={`px-3 py-1.5 rounded-full shadow-sm border transition-all flex items-center gap-2 ${showOverlays.ngo ? 'bg-emerald-600 border-emerald-600 text-white ring-2 ring-emerald-500/30' : 'bg-white/95 border-slate-200 text-slate-600'}`}
              >
                 <Shield size={10} className={showOverlays.ngo ? 'text-white' : 'text-emerald-500'} />
                 <span className="text-[9px] font-bold uppercase tracking-tight">Safe Hubs</span>
              </button>
              <button 
                onClick={() => setShowOverlays(prev => ({ ...prev, hazards: !prev.hazards }))}
                className={`px-3 py-1.5 rounded-full shadow-sm border transition-all flex items-center gap-2 ${showOverlays.hazards ? 'bg-orange-600 border-orange-600 text-white ring-2 ring-orange-500/30' : 'bg-white/95 border-slate-200 text-slate-600'}`}
              >
                 <AlertTriangle size={10} className={showOverlays.hazards ? 'text-white' : 'text-orange-500'} />
                 <span className="text-[9px] font-bold uppercase tracking-tight">Hazards</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 items-end pointer-events-auto">
            {/* Safety Audit (SafetiPin) */}
            <button 
              onClick={() => setIsAuditing(true)}
              className="bg-white text-slate-900 p-4 rounded-2xl font-black shadow-xl flex items-center gap-3 border border-slate-200 hover:bg-slate-50 transition-all uppercase tracking-widest text-[10px]"
            >
              <Star size={18} className="text-emerald-500" />
              Safety Audit
            </button>

            {/* Rapid Report Button */}
            <button 
              onClick={() => setIsReporting(true)}
              className="bg-white text-slate-900 p-4 rounded-2xl font-black shadow-xl flex items-center gap-3 border border-slate-200 hover:bg-slate-50 transition-all uppercase tracking-widest text-[10px]"
            >
              <AlertTriangle size={18} className="text-orange-500" />
              Report Live Hazard
            </button>

            {activeRoute && !activeTrip && (
              <button 
                onClick={startTrip}
                className="bg-blue-600 text-white px-8 py-5 rounded-3xl font-black shadow-2xl flex items-center gap-3 hover:bg-blue-700 transition-all uppercase tracking-[0.2em] text-[10px] border-b-4 border-blue-800"
              >
                <Zap size={14} /> Initialize Pulse Tracking
              </button>
            )}
          </div>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative">
          <MapComponent 
            userLocation={userLocation}
            source={source}
            incidents={showOverlays.hazards ? incidents : []}
            hubs={allHubs}
            activeRoute={activeRoute}
            destination={destination}
            showPolice={showOverlays.police}
            showNgo={showOverlays.ngo}
            isVerifiedDriver={driverProfile?.isVerified}
            safetyAudits={safetyAudits}
            sosAlerts={sosAlerts}
            activeUsers={activeUsers}
            focusLocation={focusLocation}
            driverLocation={profile?.role === UserRole.USER && activeTrip?.status === 'active' && activeTrip?.driver_lat != null && activeTrip?.driver_lon != null ? { lat: activeTrip.driver_lat, lng: activeTrip.driver_lon } : null}
            passengerLocation={profile?.role === UserRole.DRIVER && activeTrip?.status === 'active' && activeTrip?.current_lat != null && activeTrip?.current_lon != null ? { lat: activeTrip.current_lat, lng: activeTrip.current_lon } : null}
            liveObstacles={liveObstacles}
            onMapClick={(lat, lng, type) => {
              if (type === 'source') {
                const newSource = { lat, lng };
                setSource(newSource);
                setSourceQuery(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
                calculateBalancedRoute({ start: newSource });
              } else {
                const newDest = { lat, lng };
                setDestination(newDest);
                setDestQuery(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
                calculateBalancedRoute({ end: newDest });
              }
            }}
          />

          {/* SOS Button - Relocated to right side */}
           <motion.button 
             whileTap={{ scale: 0.95 }}
             onClick={triggerSOS}
             className="absolute top-6 right-6 w-20 h-20 bg-red-600 rounded-full flex items-center justify-center shadow-2xl border-4 border-white z-[1100] ring-12 ring-red-500/10 hover:ring-red-500/20"
           >
             <span className="text-white font-black text-xl tracking-tighter">SOS</span>
          </motion.button>

          {/* SOS Active Overlay */}
          <AnimatePresence>
            {isSOSActive && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-red-600/20 backdrop-blur-[2px] z-[1200] pointer-events-none flex items-center justify-center"
              >
                <div className="bg-red-600 text-white px-8 py-4 rounded-full font-black text-2xl animate-bounce shadow-2xl flex items-center gap-4">
                  <ShieldAlert size={32} /> SOS ACTIVE - HELP ON THE WAY
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hazard Alert Notification */}
          <AnimatePresence>
            {hazardAlert && (
              <motion.div 
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 20, opacity: 1 }}
                exit={{ x: -100, opacity: 0 }}
                className="absolute bottom-12 left-6 w-80 bg-red-600 text-white rounded-3xl shadow-2xl p-5 border-4 border-red-500/50 z-[1000]"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-white rounded-2xl p-2.5">
                    <AlertCircle className="text-red-600 w-8 h-8" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-black text-lg leading-tight uppercase tracking-tight">Hazard Ahead</h3>
                    <p className="text-xs text-red-50 opacity-90 mt-1 font-medium">{hazardAlert}</p>
                  </div>
                </div>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => setHazardAlert(null)} className="flex-1 bg-white text-red-600 py-3 rounded-xl text-xs font-black uppercase tracking-widest">Dismiss</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Status Bar */}
        <div className="h-12 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
           <div className="flex gap-6">
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-500 shadow-sm shadow-green-200"></div> GPS Pulse: Locked</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500 shadow-sm shadow-blue-200"></div> Sync: Real-time</span>
           </div>
           <div className="flex gap-6 items-center">
               <span>Risk Avoidance: {activeTrip?.hazardsAvoided || '00'}</span>
               {safetyTimer !== null && (
                 <span className="text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-100 flex items-center gap-2">
                   <Clock size={10} /> Safety Timer: {Math.floor(safetyTimer / 60)}:{(safetyTimer % 60).toString().padStart(2, '0')}
                 </span>
               )}
               <span className="text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 italic">
                 {activeTrip?.estimatedArrival ? `ETA: ${new Date(activeTrip.estimatedArrival instanceof Date ? activeTrip.estimatedArrival : (activeTrip.estimatedArrival.seconds * 1000)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : `ETA: ${activeRoute ? '14 MINS' : '-- MINS'}`}
               </span>
           </div>
        </div>
      </main>

      {/* Reporting Overlay */}
      <AnimatePresence>
        {isReporting && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[2000] flex items-center justify-center p-6"
          >
            <div className="bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl">
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                 <h3 className="font-black text-slate-900 uppercase italic">Signal Community Hazard</h3>
                 <button onClick={() => setIsReporting(false)} className="p-2 bg-white rounded-xl shadow-sm border border-slate-200"><X size={20}/></button>
              </div>
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => reportIncident('pothole')}
                    className="flex flex-col items-center gap-3 p-6 bg-slate-50 border border-slate-100 rounded-3xl hover:border-orange-500 hover:bg-orange-50 transition-all font-bold group"
                  >
                    <AlertCircle className="text-slate-400 group-hover:text-orange-500 w-8 h-8" />
                    <span className="text-[10px] uppercase tracking-widest">Road Hazard</span>
                  </button>
                  <button 
                    onClick={() => reportIncident('crime')}
                    className="flex flex-col items-center gap-3 p-6 bg-slate-50 border border-slate-100 rounded-3xl hover:border-red-500 hover:bg-red-50 transition-all font-bold group"
                  >
                    <ShieldAlert className="text-slate-400 group-hover:text-red-500 w-8 h-8" />
                    <span className="text-[10px] uppercase tracking-widest">Security Risk</span>
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 font-bold text-center uppercase tracking-widest leading-relaxed">
                  Incidents are sent for strategic verification.<br/>False signals may impact your safety trust index.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Portal Overlay */}
      <AnimatePresence>
        {isBookingMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[2000] flex items-center justify-center p-6"
          >
            <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                 <div>
                   <h3 className="font-black text-slate-900 uppercase italic">Book Ride</h3>
                   <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                     {selectedVehicleType} selected | {availableDrivers.length} registered online drivers
                   </p>
                 </div>
                 <button onClick={() => setIsBookingMode(false)}><X size={20}/></button>
              </div>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {availableDrivers.map(driver => (
                  <div key={driver.id} className={`p-4 rounded-2xl flex items-center justify-between border ${
                    driver.vehicleType === selectedVehicleType ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{driver.nameplate}</p>
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                          driver.vehicleType === selectedVehicleType ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                        }`}>
                          {driver.vehicleType || normalizeVehicleType(driver.vehicle_type || driver.vehicleType)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{driver.name}</p>
                      <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle size={10} /> Verified Professional
                      </p>
                      {driver.distance !== null && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          Distance: {(driver.distance / 1000).toFixed(1)} km
                        </p>
                      )}
                      <p className="text-[10px] text-emerald-700 font-black uppercase tracking-wider">
                        Match score: {Math.round(driver.matchScore || 0)}
                      </p>
                    </div>
                    <button 
                      onClick={() => bookDriver(driver.id)}
                      className={`${driver.vehicleType === selectedVehicleType ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'} text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all`}
                    >
                      Request
                    </button>
                  </div>
                ))}
                {availableDrivers.length === 0 && <p className="text-center text-slate-400 font-bold py-10 uppercase text-xs">No drivers available in vicinity</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Booking Requests Overlay */}
      <AnimatePresence>
        {bookingRequests.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-4 right-4 z-[1500] w-80 max-h-96 overflow-hidden"
          >
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200">
              <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-black text-slate-900 uppercase text-sm">
                  {profile?.role === 'driver' ? 'Booking Requests' : 'Your Bookings'}
                </h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {bookingRequests.map(request => (
                  <div key={request.id} className="p-4 border-b border-slate-100 last:border-b-0">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-xs text-slate-900">
                          {profile?.role === 'driver' ? request.user_name : request.driver_name}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {request.pickup_address} → {request.dropoff_address}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-black uppercase tracking-wider">
                          {request.requested_vehicle_type || 'ride'} | {request.distance_km ? `${Number(request.distance_km).toFixed(1)} km` : 'distance pending'} | ₹{Math.round(request.estimated_price || 0)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(request.created_at).toLocaleString()}
                        </p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                        request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        request.status === 'accepted' ? 'bg-green-100 text-green-800' :
                        request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {request.status}
                      </span>
                    </div>
                    
                    {request.status === 'pending' && (
                      <div className="flex gap-2 mt-3">
                        {profile?.role === 'driver' ? (
                          <>
                            <button 
                              onClick={() => handleAcceptBooking(request.id)}
                              className="flex-1 bg-green-600 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-green-700 transition-all"
                            >
                              Accept
                            </button>
                            <button 
                              onClick={() => handleRejectBooking(request.id)}
                              className="flex-1 bg-red-600 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-red-700 transition-all"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button 
                            onClick={() => handleCancelBooking(request.id)}
                            className="flex-1 bg-gray-600 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-700 transition-all"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    )}
                    
                    {request.status === 'accepted' && (
                      <div className="mt-2">
                        <p className="text-xs text-green-700 font-bold">
                          ✓ Booking confirmed! Driver is on the way.
                        </p>
                      </div>
                    )}
                    
                    {request.status === 'rejected' && (
                      <div className="mt-2">
                        <p className="text-xs text-red-700 font-bold">
                          ✗ Booking rejected by driver.
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[2000] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                   <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase italic">Workspace Settings</h2>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Configure your safety environment</p>
                </div>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-white rounded-xl transition-all shadow-sm border border-slate-200"><X size={20} /></button>
              </div>
              <div className="p-8 space-y-8">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Emergency Dispatch Emails ({emergencyEmails.length}/2)</p>
                  <div className="space-y-3 mb-4">
                    {emergencyEmails.map((email, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm">
                        <span className="text-sm font-bold text-slate-700">{email}</span>
                        <button 
                          onClick={() => setEmergencyEmails(prev => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                    {emergencyEmails.length < 2 && (
                      <div className="flex gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-100">
                        <input 
                          type="email" 
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          placeholder="dispatch@example.com"
                          className="flex-1 px-4 py-3 bg-white border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 transition-all shadow-sm"
                        />
                        <button 
                          onClick={() => {
                            if (newEmail) {
                              setEmergencyEmails(prev => [...prev, newEmail]);
                              setNewEmail('');
                            }
                          }}
                          className="bg-slate-900 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                
                <button 
                  onClick={saveEmergencyEmails}
                  className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 text-xs"
                >
                  Commit System Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {profile?.role === UserRole.DRIVER && (
        <DashboardOverlay 
          userLocation={userLocation} 
          activePassengers={activePassengers}
          acceptTrip={acceptTrip}
        />
      )}
      {profile?.role === UserRole.AGENT && (
        <DashboardOverlay 
          userLocation={userLocation} 
          activePassengers={activePassengers}
          acceptTrip={acceptTrip}
        />
      )}
      <SafetyAuditDialog />
    </div>
  );
}



function DashboardOverlay({ 
  userLocation, 
  activePassengers, 
  acceptTrip
}: { 
  userLocation: { lat: number; lng: number } | null,
  activePassengers: any[],
  acceptTrip: (id: string) => Promise<void>
}) {
  const { profile, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [newIncident, setNewIncident] = useState({ type: 'pothole', desc: '' });

  const approve = async (item: any) => {
    try {
      if (item.type === 'driver') {
        await api.updateDriver(item.id, { is_verified: true });
      } else {
        await api.updateIncident(item.id, { verified: true });
      }
      setData(prev => prev.filter(p => p.id !== item.id));
    } catch (e) {
      console.error("Approve Error:", e);
    }
  };

  const addIncidentByAgent = async () => {
    if (!user || !userLocation) return;
    try {
      await api.createIncident({
        type: newIncident.type,
        text: newIncident.desc,
        lat: userLocation.lat,
        lon: userLocation.lng,
        city: 'Pune'
      });
      alert("Strategic Incident Recorded and Verified.");
      setNewIncident({ type: 'pothole', desc: '' });
    } catch (e) {
       console.error("Add Agent Incident Error:", e);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-32 right-8 bg-slate-900 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl shadow-slate-400 z-[1001] hover:scale-110 transition-all border border-slate-700"
      >
        <Settings className="w-6 h-6" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 rounded-full border-2 border-white" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[2000] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="bg-white w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-2">
                    Operations Terminal
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Driver Status & Navigation Metrics
                  </p>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-3 bg-white hover:bg-slate-50 text-slate-400 hover:text-slate-900 rounded-2xl border border-slate-200 transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-10 max-h-[70vh] overflow-y-auto space-y-8 text-slate-800">
                  <div className="space-y-8">
                    {/* Driver Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Verification Status</p>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${profile?.isVerified ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                            <Shield className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-900 leading-none mb-1">
                              {profile?.isVerified ? 'FULLY VERIFIED' : 'PENDING'}
                            </p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter italic">Auth Protocol v.1.0</p>
                          </div>
                        </div>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Safety Rating</p>
                        <p className="text-3xl font-black text-slate-900 leading-none">4.92<span className="text-sm text-blue-600">/5.0</span></p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Active Missions</h3>
                      {activePassengers.length === 0 ? (
                        <div className="p-10 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem]">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">No Scheduled Missions</p>
                          <p className="text-[10px] text-slate-300 italic">Assign yourself to a safety corridor on the map.</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {activePassengers.map(p => (
                            <div key={p.id} className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${p.status === 'pending' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                  <UserIcon size={18} />
                                </div>
                                <div>
                                   <p className="text-sm font-bold text-slate-900">Trip {p.id?.substring(0,6) || 'xxxxxx'}</p>
                                   <p className={`text-[10px] font-bold uppercase tracking-wider ${p.status === 'pending' ? 'text-amber-600' : 'text-slate-400'}`}>
                                     {p.status === 'pending' ? 'Awaiting Acceptance' : 'Live Tracking'}
                                   </p>
                                   {p.status === 'pending' && userLocation && p.start_lat != null && p.start_lon != null && (
                                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                       Distance: {(getDistance(userLocation.lat, userLocation.lng, p.start_lat, p.start_lon) / 1000).toFixed(1)} km
                                     </p>
                                   )}
                                </div>
                              </div>
                              {p.status === 'pending' ? (
                                <button 
                                  onClick={() => acceptTrip(p.id!)}
                                  className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
                                >
                                  Accept
                                </button>
                              ) : (
                                <button className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">
                                  Track
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

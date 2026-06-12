// API client for custom backend
const API_BASE = ""; // Relative paths work since Vite proxies to Express

const getAuthHeader = () => {
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const api = {
  async signup(data: any) {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Signup failed");
    localStorage.setItem("auth_token", result.token);
    return result.user;
  },

  async login(data: any) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Login failed");
    localStorage.setItem("auth_token", result.token);
    return result.user;
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) {
      localStorage.removeItem("auth_token");
      return null;
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  },

  async getIncidents() {
    const res = await fetch(`${API_BASE}/api/incidents`);
    return res.json();
  },

  async getHubs() {
    const res = await fetch(`${API_BASE}/api/hubs`);
    return res.json();
  },

  async getSafetyScore(lat: number, lon: number) {
    const res = await fetch(`${API_BASE}/api/safety-score?lat=${lat}&lon=${lon}`);
    return res.json();
  },

  async createIncident(data: any) {
    const res = await fetch(`${API_BASE}/api/incidents`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async createTrip(data: any) {
    const res = await fetch(`${API_BASE}/api/trips`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateTrip(id: string, data: any) {
    const res = await fetch(`${API_BASE}/api/trips/${id}`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async getTrips() {
    const res = await fetch(`${API_BASE}/api/trips`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async getDrivers() {
    const res = await fetch(`${API_BASE}/api/drivers`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async updateDriverLocation(lat: number, lon: number) {
    const res = await fetch(`${API_BASE}/api/drivers/location`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lon }),
    });
    return res.json();
  },

  async updateDriverStatus(isOnline: boolean) {
    const res = await fetch(`${API_BASE}/api/drivers/status`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ isOnline }),
    });
    return res.json();
  },

  async respondToTripOffer(tripId: string, action: 'accept' | 'decline') {
    const res = await fetch(`${API_BASE}/api/trips/${tripId}/respond`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    return res.json();
  },

  async acceptTrip(id: string) {
    const res = await fetch(`${API_BASE}/api/trips/${id}/accept`, {
      method: "PATCH",
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async sendSos(data: any) {
    const res = await fetch(`${API_BASE}/api/sos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateDriver(id: string, data: any) {
    const res = await fetch(`${API_BASE}/api/drivers/${id}`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateIncident(id: string, data: any) {
    const res = await fetch(`${API_BASE}/api/incidents/${id}`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async getUsers() {
    const res = await fetch(`${API_BASE}/api/users`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async updateUser(id: string, data: any) {
    const res = await fetch(`${API_BASE}/api/users/${id}`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async deleteUser(id: string) {
    const res = await fetch(`${API_BASE}/api/users/${id}`, {
      method: "DELETE",
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async submitAudit(data: any) {
    const res = await fetch(`${API_BASE}/api/audits`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async createBookingRequest(data: any) {
    const res = await fetch(`${API_BASE}/api/booking-requests`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create booking request");
    return res.json();
  },

  async getBookingRequests() {
    const res = await fetch(`${API_BASE}/api/booking-requests`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async updateBookingRequest(id: string, status: string) {
    const res = await fetch(`${API_BASE}/api/booking-requests/${id}`, {
      method: "PATCH",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error("Failed to update booking request");
    return res.json();
  },

  async getLiveObstacles(lat?: number, lon?: number, radius?: number, type?: string) {
    const params = new URLSearchParams();
    if (lat !== undefined) params.append('lat', lat.toString());
    if (lon !== undefined) params.append('lon', lon.toString());
    if (radius !== undefined) params.append('radius', radius.toString());
    if (type) params.append('type', type);
    
    const res = await fetch(`${API_BASE}/api/live-obstacles?${params}`);
    return res.json();
  },

  async createLiveObstacle(data: any) {
    const res = await fetch(`${API_BASE}/api/live-obstacles`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create obstacle");
    return res.json();
  },

  async getLiveObstacleStats() {
    const res = await fetch(`${API_BASE}/api/live-obstacles/stats`);
    return res.json();
  },

  async getLiveTraffic(lat: number, lon: number, radius?: number) {
    const params = new URLSearchParams();
    params.append('lat', lat.toString());
    params.append('lon', lon.toString());
    if (radius !== undefined) params.append('radius', radius.toString());
    
    const res = await fetch(`${API_BASE}/api/traffic/live?${params}`);
    return res.json();
  },

  async refreshLiveTraffic(lat: number, lon: number) {
    const res = await fetch(`${API_BASE}/api/traffic/refresh`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lon }),
    });
    return res.json();
  },

  async refreshLiveData(lat: number, lon: number) {
    const res = await fetch(`${API_BASE}/api/refresh-live-data`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lon }),
    });
    return res.json();
  },

  async refreshRouteData(startLat: number, startLng: number, endLat: number, endLng: number, routeCoords?: any[]) {
    // Compress route data to prevent Payload Too Large error
    let compressedRouteCoords = [];
    if (routeCoords && routeCoords.length > 0) {
      // Sample route coordinates to reduce payload size
      const maxPoints = 500; // Limit to 500 points to avoid payload issues
      const step = Math.max(1, Math.floor(routeCoords.length / maxPoints));
      
      // Always include first and last points
      compressedRouteCoords = [routeCoords[0]];
      
      // Sample intermediate points
      for (let i = step; i < routeCoords.length - 1; i += step) {
        compressedRouteCoords.push(routeCoords[i]);
      }
      
      // Always include last point
      if (routeCoords.length > 1) {
        compressedRouteCoords.push(routeCoords[routeCoords.length - 1]);
      }
      
      console.log(`Route compression: ${routeCoords.length} -> ${compressedRouteCoords.length} points`);
    }

    const res = await fetch(`${API_BASE}/api/refresh-route-data`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ 
        startPoint: { lat: startLat, lng: startLng },
        endPoint: { lat: endLat, lng: endLng },
        routeCoords: compressedRouteCoords 
      }),
    });
    return res.json();
  },

  // Safety Trip Monitoring System
  async startSafetyTrip(userId: string, startLocation: string, endLocation: string, startLat: number, startLng: number, endLat: number, endLng: number, expectedArrivalTime: string, sosContacts: string[]) {
    const res = await fetch(`${API_BASE}/api/trips/start`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        startLocation,
        endLocation,
        startLat,
        startLng,
        endLat,
        endLng,
        expectedArrivalTime,
        sosContacts
      }),
    });
    return res.json();
  },

  async getActiveTrips(userId: string) {
    const res = await fetch(`${API_BASE}/api/trips/active/${userId}`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async completeTrip(tripId: number) {
    const res = await fetch(`${API_BASE}/api/trips/complete`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ tripId }),
    });
    return res.json();
  },

  async triggerSOS(tripId: number, reason?: string) {
    const res = await fetch(`${API_BASE}/api/trips/sos`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ tripId, reason }),
    });
    return res.json();
  },

  async updateTripLocation(tripId: number, lat: number, lng: number) {
    const res = await fetch(`${API_BASE}/api/trips/location`, {
      method: "POST",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ tripId, lat, lng }),
    });
    return res.json();
  },

  // Maharashtra location-based obstacles
  async getLocationBasedObstacles(lat: number, lng: number, radius: number = 10) {
    const res = await fetch(`${API_BASE}/api/live-obstacles?lat=${lat}&lng=${lng}&radius=${radius}`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async getMaharashtraRegions() {
    const res = await fetch(`${API_BASE}/api/maharashtra-regions`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  async getRoadObstacles(roadName: string) {
    const res = await fetch(`${API_BASE}/api/road-obstacles/${encodeURIComponent(roadName)}`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  // CSV incident data
  async getCSVIncidents(lat: number, lng: number, radius: number = 10) {
    const res = await fetch(`${API_BASE}/api/csv-incidents?lat=${lat}&lng=${lng}&radius=${radius}`, {
      headers: getAuthHeader(),
    });
    return res.json();
  },

  logout() {
    localStorage.removeItem("auth_token");
    window.location.reload();
  }
};

/**
 * Smart Vehicle Suggestion Service for SafeRouteX
 * Implements intelligent vehicle recommendations based on multiple factors
 */

export interface RouteData {
  distance: number; // in km
  duration: number; // in minutes
  riskScore: number; // 0-100
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  routeType: 'highway' | 'city' | 'mixed' | 'rural';
  trafficLevel: 'low' | 'medium' | 'high';
  parkingAvailable: boolean;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
}

export interface WeatherData {
  condition: 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';
  temperature: number; // in Celsius
  windSpeed: number; // in km/h
  visibility: number; // in km
}

export interface VehicleOptions {
  type: 'motorcycle' | 'car' | 'taxi' | 'auto' | 'suv';
  baseCost: number; // per km
  availability: number; // 0-1 (percentage of available drivers)
  avgRating: number; // 0-5
  safetyScore: number; // 0-100
  comfortScore: number; // 0-100
  capacity: number; // max passengers
}

export interface SuggestionFactors {
  distance: number;
  weather: number;
  traffic: number;
  safety: number;
  cost: number;
  comfort: number;
  availability: number;
  timeOfDay: number;
}

export interface VehicleSuggestion {
  vehicle: VehicleOptions;
  score: number;
  factors: SuggestionFactors;
  reasoning: string[];
  estimatedCost: number;
  estimatedTime: number;
  confidence: number;
}

export class VehicleSuggestionService {
  private static readonly VEHICLE_CONFIGS: Record<string, VehicleOptions> = {
    motorcycle: {
      type: 'motorcycle',
      baseCost: 8,
      availability: 0.7,
      avgRating: 4.2,
      safetyScore: 65,
      comfortScore: 70,
      capacity: 1
    },
    car: {
      type: 'car',
      baseCost: 12,
      availability: 0.8,
      avgRating: 4.5,
      safetyScore: 85,
      comfortScore: 90,
      capacity: 4
    },
    taxi: {
      type: 'taxi',
      baseCost: 15,
      availability: 0.9,
      avgRating: 4.3,
      safetyScore: 80,
      comfortScore: 85,
      capacity: 4
    },
    auto: {
      type: 'auto',
      baseCost: 10,
      availability: 0.6,
      avgRating: 4.0,
      safetyScore: 70,
      comfortScore: 75,
      capacity: 3
    },
    suv: {
      type: 'suv',
      baseCost: 18,
      availability: 0.4,
      avgRating: 4.6,
      safetyScore: 95,
      comfortScore: 95,
      capacity: 6
    }
  };

  /**
   * Main vehicle suggestion algorithm
   */
  static async suggestVehicle(
    route: RouteData,
    weather: WeatherData,
    userPreferences?: {
      preferredVehicle?: string;
      budget?: number;
      prioritizeSafety?: boolean;
      prioritizeComfort?: boolean;
    }
  ): Promise<VehicleSuggestion[]> {
    const suggestions: VehicleSuggestion[] = [];

    for (const [vehicleType, vehicleConfig] of Object.entries(this.VEHICLE_CONFIGS)) {
      const factors = this.calculateFactors(route, weather, vehicleConfig);
      const score = this.calculateOverallScore(factors, userPreferences);
      const reasoning = this.generateReasoning(route, weather, vehicleConfig, factors);
      const estimatedCost = this.calculateCost(route, vehicleConfig);
      const estimatedTime = this.calculateTime(route, vehicleConfig, factors);
      const confidence = this.calculateConfidence(factors);

      suggestions.push({
        vehicle: vehicleConfig,
        score,
        factors,
        reasoning,
        estimatedCost,
        estimatedTime,
        confidence
      });
    }

    // Sort by score (highest first)
    return suggestions.sort((a, b) => b.score - a.score);
  }

  /**
   * Calculate individual factors for each vehicle type
   */
  private static calculateFactors(
    route: RouteData,
    weather: WeatherData,
    vehicle: VehicleOptions
  ): SuggestionFactors {
    // Distance factor (0-100)
    let distanceFactor = 50;
    if (route.distance < 5) {
      distanceFactor = vehicle.type === 'motorcycle' ? 90 : 60;
    } else if (route.distance > 20) {
      distanceFactor = vehicle.type === 'car' || vehicle.type === 'suv' ? 90 : 40;
    }

    // Weather factor (0-100)
    let weatherFactor = 50;
    if (weather.condition === 'rain' || weather.condition === 'storm') {
      weatherFactor = vehicle.type === 'motorcycle' ? 20 : 80;
    } else if (weather.condition === 'clear') {
      weatherFactor = vehicle.type === 'motorcycle' ? 90 : 70;
    }

    // Traffic factor (0-100)
    let trafficFactor = 50;
    if (route.trafficLevel === 'high') {
      trafficFactor = vehicle.type === 'motorcycle' ? 80 : 30;
    } else if (route.trafficLevel === 'low') {
      trafficFactor = vehicle.type === 'car' ? 80 : 60;
    }

    // Safety factor (0-100)
    const safetyFactor = vehicle.safetyScore;

    // Cost factor (0-100, inverted - lower cost = higher factor)
    const costFactor = Math.max(0, 100 - (vehicle.baseCost * 2));

    // Comfort factor (0-100)
    const comfortFactor = vehicle.comfortScore;

    // Availability factor (0-100)
    const availabilityFactor = vehicle.availability * 100;

    // Time of day factor (0-100)
    let timeOfDayFactor = 50;
    if (route.timeOfDay === 'night') {
      timeOfDayFactor = vehicle.type === 'car' || vehicle.type === 'suv' ? 90 : 40;
    } else if (route.timeOfDay === 'morning' || route.timeOfDay === 'evening') {
      timeOfDayFactor = vehicle.type === 'motorcycle' ? 70 : 60;
    }

    return {
      distance: distanceFactor,
      weather: weatherFactor,
      traffic: trafficFactor,
      safety: safetyFactor,
      cost: costFactor,
      comfort: comfortFactor,
      availability: availabilityFactor,
      timeOfDay: timeOfDayFactor
    };
  }

  /**
   * Calculate overall score based on factors and user preferences
   */
  private static calculateOverallScore(
    factors: SuggestionFactors,
    preferences?: {
      preferredVehicle?: string;
      budget?: number;
      prioritizeSafety?: boolean;
      prioritizeComfort?: boolean;
    }
  ): number {
    let weights = {
      distance: 0.15,
      weather: 0.20,
      traffic: 0.15,
      safety: 0.20,
      cost: 0.15,
      comfort: 0.10,
      availability: 0.05
    };

    // Adjust weights based on user preferences
    if (preferences?.prioritizeSafety) {
      weights.safety = 0.35;
      weights.cost = 0.10;
      weights.comfort = 0.05;
    }

    if (preferences?.prioritizeComfort) {
      weights.comfort = 0.25;
      weights.safety = 0.15;
      weights.cost = 0.10;
    }

    const weightedScore = 
      factors.distance * weights.distance +
      factors.weather * weights.weather +
      factors.traffic * weights.traffic +
      factors.safety * weights.safety +
      factors.cost * weights.cost +
      factors.comfort * weights.comfort +
      factors.availability * weights.availability;

    // Bonus for preferred vehicle
    if (preferences?.preferredVehicle) {
      const vehicleConfig = this.VEHICLE_CONFIGS[preferences.preferredVehicle];
      if (vehicleConfig) {
        return Math.min(100, weightedScore + 10);
      }
    }

    return Math.min(100, weightedScore);
  }

  /**
   * Generate reasoning for the suggestion
   */
  private static generateReasoning(
    route: RouteData,
    weather: WeatherData,
    vehicle: VehicleOptions,
    factors: SuggestionFactors
  ): string[] {
    const reasoning: string[] = [];

    // Distance reasoning
    if (factors.distance > 80) {
      reasoning.push(`Ideal for ${route.distance < 10 ? 'short' : 'long'} distance travel`);
    }

    // Weather reasoning
    if (weather.condition === 'rain' && vehicle.type !== 'motorcycle') {
      reasoning.push('Good choice for rainy weather - covered transport');
    } else if (weather.condition === 'clear' && vehicle.type === 'motorcycle') {
      reasoning.push('Perfect for clear weather conditions');
    }

    // Traffic reasoning
    if (route.trafficLevel === 'high' && vehicle.type === 'motorcycle') {
      reasoning.push('Excellent for heavy traffic - easy maneuverability');
    }

    // Safety reasoning
    if (route.riskScore > 70 && vehicle.safetyScore > 80) {
      reasoning.push('High safety rating for this route');
    }

    // Cost reasoning
    if (factors.cost > 80) {
      reasoning.push('Most economical option');
    }

    // Comfort reasoning
    if (factors.comfort > 85) {
      reasoning.push('High comfort level for longer journeys');
    }

    // Time reasoning
    if (route.timeOfDay === 'night' && (vehicle.type === 'car' || vehicle.type === 'suv')) {
      reasoning.push('Safe option for night travel');
    }

    return reasoning;
  }

  /**
   * Calculate estimated cost
   */
  private static calculateCost(route: RouteData, vehicle: VehicleOptions): number {
    let baseCost = route.distance * vehicle.baseCost;

    // Traffic surcharge
    if (route.trafficLevel === 'high') {
      baseCost *= 1.2;
    }

    // Night surcharge
    if (route.timeOfDay === 'night') {
      baseCost *= 1.15;
    }

    // Weather surcharge (would be passed as parameter in real implementation)
    // For now, we'll skip weather-based cost adjustment

    return Math.round(baseCost * 100) / 100;
  }

  /**
   * Calculate estimated time
   */
  private static calculateTime(
    route: RouteData,
    vehicle: VehicleOptions,
    factors: SuggestionFactors
  ): number {
    let baseTime = route.duration;

    // Traffic adjustments
    if (route.trafficLevel === 'high') {
      if (vehicle.type === 'motorcycle') {
        baseTime *= 0.8; // Motorcycles navigate traffic better
      } else {
        baseTime *= 1.3;
      }
    }

    // Route type adjustments
    if (route.routeType === 'highway' && (vehicle.type === 'car' || vehicle.type === 'suv')) {
      baseTime *= 0.9;
    }

    return Math.round(baseTime);
  }

  /**
   * Calculate confidence score
   */
  private static calculateConfidence(factors: SuggestionFactors): number {
    const avgFactor = Object.values(factors).reduce((sum, val) => sum + val, 0) / Object.keys(factors).length;
    return Math.round(avgFactor);
  }

  /**
   * Get real-time traffic data (mock implementation)
   */
  static async getTrafficData(lat: number, lng: number): Promise<{
    level: 'low' | 'medium' | 'high';
    congestion: number;
  }> {
    // In a real implementation, this would call a traffic API
    // For now, return mock data based on time
    const hour = new Date().getHours();
    
    if (hour >= 7 && hour <= 9 || hour >= 17 && hour <= 19) {
      return { level: 'high', congestion: 0.8 };
    } else if (hour >= 10 && hour <= 16) {
      return { level: 'medium', congestion: 0.5 };
    } else {
      return { level: 'low', congestion: 0.2 };
    }
  }

  /**
   * Get weather data (mock implementation)
   */
  static async getWeatherData(lat: number, lng: number): Promise<WeatherData> {
    // In a real implementation, this would call a weather API
    // For now, return mock data
    return {
      condition: 'clear',
      temperature: 25,
      windSpeed: 10,
      visibility: 10
    };
  }
}

export default VehicleSuggestionService;

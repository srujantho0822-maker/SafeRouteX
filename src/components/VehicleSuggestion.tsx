import React, { useState, useEffect } from 'react';
import { Car, Bike, Truck, Zap, Shield, Clock, DollarSign, Star, TrendingUp, AlertTriangle } from 'lucide-react';

interface VehicleSuggestion {
  vehicle: {
    type: 'motorcycle' | 'car' | 'taxi' | 'auto' | 'suv';
    baseCost: number;
    availability: number;
    avgRating: number;
    safetyScore: number;
    comfortScore: number;
    capacity: number;
  };
  score: number;
  factors: {
    distance: number;
    weather: number;
    traffic: number;
    safety: number;
    cost: number;
    comfort: number;
    availability: number;
    timeOfDay: number;
  };
  reasoning: string[];
  estimatedCost: number;
  estimatedTime: number;
  confidence: number;
}

interface VehicleSuggestionProps {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance: number;
  duration: number;
  riskScore: number;
  onVehicleSelect?: (vehicle: VehicleSuggestion) => void;
  userPreferences?: {
    preferredVehicle?: string;
    budget?: number;
    prioritizeSafety?: boolean;
    prioritizeComfort?: boolean;
  };
}

export default function VehicleSuggestion({
  startLat,
  startLng,
  endLat,
  endLng,
  distance,
  duration,
  riskScore,
  onVehicleSelect,
  userPreferences
}: VehicleSuggestionProps) {
  const [suggestions, setSuggestions] = useState<VehicleSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchVehicleSuggestions();
  }, [startLat, startLng, endLat, endLng, distance, riskScore]);

  const fetchVehicleSuggestions = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startLat: startLat.toString(),
        startLng: startLng.toString(),
        endLat: endLat.toString(),
        endLng: endLng.toString(),
        distance: distance.toString(),
        duration: duration.toString(),
        riskScore: riskScore.toString(),
        ...(userPreferences?.preferredVehicle && { preferredVehicle: userPreferences.preferredVehicle }),
        ...(userPreferences?.budget && { budget: userPreferences.budget.toString() }),
        ...(userPreferences?.prioritizeSafety && { prioritizeSafety: 'true' }),
        ...(userPreferences?.prioritizeComfort && { prioritizeComfort: 'true' })
      });

      const response = await fetch(`/api/vehicle-suggestion?${params}`);
      const data = await response.json();

      if (data.success) {
        setSuggestions(data.suggestions);
      } else {
        setError(data.error || 'Failed to get suggestions');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getVehicleIcon = (type: string) => {
    switch (type) {
      case 'motorcycle':
        return <Bike className="w-6 h-6" />;
      case 'car':
        return <Car className="w-6 h-6" />;
      case 'suv':
        return <Truck className="w-6 h-6" />;
      case 'auto':
        return <Zap className="w-6 h-6" />;
      default:
        return <Car className="w-6 h-6" />;
    }
  };

  const getVehicleColor = (type: string) => {
    switch (type) {
      case 'motorcycle':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'car':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'suv':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'auto':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'taxi':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'bg-green-500';
    if (confidence >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center space-x-2 text-red-600">
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </div>
        <button
          onClick={fetchVehicleSuggestions}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Smart Vehicle Suggestions</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <TrendingUp className="w-4 h-4" />
          <span>AI-Powered Recommendations</span>
        </div>
      </div>

      <div className="space-y-4">
        {suggestions.map((suggestion, index) => (
          <div
            key={suggestion.vehicle.type}
            className={`border rounded-lg p-4 transition-all cursor-pointer hover:shadow-md ${
              index === 0 ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
            }`}
            onClick={() => onVehicleSelect?.(suggestion)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full border ${getVehicleColor(suggestion.vehicle.type)}`}>
                  {getVehicleIcon(suggestion.vehicle.type)}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-semibold text-gray-900 capitalize">
                      {suggestion.vehicle.type}
                    </h4>
                    {index === 0 && (
                      <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
                        Best Match
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                    <div className="flex items-center space-x-1">
                      <Star className="w-3 h-3" />
                      <span>{suggestion.vehicle.avgRating}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Shield className="w-3 h-3" />
                      <span>{suggestion.vehicle.safetyScore}%</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span>Capacity: {suggestion.vehicle.capacity}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className={`text-2xl font-bold ${getScoreColor(suggestion.score)}`}>
                  {suggestion.score}%
                </div>
                <div className="text-xs text-gray-500">Match Score</div>
                <div className={`mt-2 w-12 h-1 rounded-full ${getConfidenceColor(suggestion.confidence)}`}></div>
                <div className="text-xs text-gray-500">{suggestion.confidence}% confidence</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="flex items-center space-x-2">
                <DollarSign className="w-4 h-4 text-green-600" />
                <div>
                  <div className="font-semibold text-gray-900">₹{suggestion.estimatedCost}</div>
                  <div className="text-xs text-gray-500">Estimated Cost</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <div>
                  <div className="font-semibold text-gray-900">{suggestion.estimatedTime} min</div>
                  <div className="text-xs text-gray-500">Est. Time</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-gray-200 rounded-full"></div>
                <div>
                  <div className="font-semibold text-gray-900">
                    {Math.round(suggestion.vehicle.availability * 100)}%
                  </div>
                  <div className="text-xs text-gray-500">Available</div>
                </div>
              </div>
            </div>

            {suggestion.reasoning.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">Why this vehicle:</span>
                  <ul className="mt-1 space-y-1">
                    {suggestion.reasoning.map((reason, i) => (
                      <li key={i} className="flex items-center space-x-1">
                        <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
              <div className="text-center">
                <div className="font-semibold text-gray-900">{suggestion.factors.distance}%</div>
                <div className="text-gray-500">Distance</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-gray-900">{suggestion.factors.traffic}%</div>
                <div className="text-gray-500">Traffic</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-gray-900">{suggestion.factors.safety}%</div>
                <div className="text-gray-500">Safety</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-gray-900">{suggestion.factors.cost}%</div>
                <div className="text-gray-500">Cost</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {suggestions.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500">
          <Car className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No vehicle suggestions available</p>
        </div>
      )}
    </div>
  );
}

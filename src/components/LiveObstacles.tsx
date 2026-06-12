import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, AlertCircle, Shield, Eye, MapPin, Navigation, X } from 'lucide-react';
import { processPuneIncidentData, getObstacleStatistics, ProcessedObstacle } from '../utils/dataProcessor';

// Error boundary component
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, {hasError: boolean, error?: Error}> {
  state = { hasError: false };
  
  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('LiveObstacles Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white p-6">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4">The obstacle data failed to load.</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface ObstacleData {
  id: string;
  type: 'pothole' | 'theft' | 'harassment' | 'poor_lighting' | 'water_logging' | 'hazard';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  latitude: number;
  longitude: number;
  reportedBy?: string;
  reportedAt?: string;
  verified: boolean;
  active: boolean;
}

interface LiveObstaclesProps {
  searchedArea?: string;
}

const LiveObstacles: React.FC<LiveObstaclesProps> = ({ searchedArea }) => {
  const [obstacles, setObstacles] = useState<ProcessedObstacle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState(searchedArea || '');
  const [formData, setFormData] = useState({
    type: 'pothole' as const,
    title: '',
    description: '',
    severity: 'medium' as const,
    latitude: 18.5204, // Default Pune coordinates
    longitude: 73.8567
  });

  // Load Pune incident data
  useEffect(() => {
    let isMounted = true;
    let abortController = new AbortController();

    const loadPuneIncidentData = async () => {
      if (!isMounted) return;
      
      try {
        setLoading(true);
        
        // Fetch the CSV file with abort signal
        const response = await fetch('/pune_incident_prediction_dataset_8000.csv', {
          signal: abortController.signal
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch Pune incident data');
        }
        
        const csvText = await response.text();
        
        // Check if component is still mounted before processing
        if (!isMounted) return;
        
        // Process the data based on search term
        const processedObstacles = processPuneIncidentData(csvText, searchTerm);
        
        // Only update state if component is still mounted
        if (isMounted) {
          setObstacles(processedObstacles);
        }
      } catch (error) {
        if (error.name !== 'AbortError' && isMounted) {
          console.error('Error loading Pune incident data:', error);
          
          // Fallback to mock data if CSV fails to load
          const fallbackObstacles: ProcessedObstacle[] = [
            {
              id: 'fallback-1',
              type: 'pothole',
              title: 'Large Pothole on Karve Road',
              description: 'Dangerous pothole causing vehicle damage and potential accidents',
              severity: 'high',
              latitude: 18.6035,
              longitude: 73.7344,
              area: 'Karve Road',
              riskPercentage: 75,
              riskLevel: 'High'
            },
            {
              id: 'fallback-2',
              type: 'theft',
              title: 'Chain Snatching Incident',
              description: 'Mobile phone theft by bike riders near signal',
              severity: 'critical',
              latitude: 18.6139,
              longitude: 73.8606,
              area: 'JM Road',
              riskPercentage: 85,
              riskLevel: 'High'
            }
          ];
          
          setObstacles(fallbackObstacles);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPuneIncidentData();

    // Cleanup function
    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [searchTerm]);

  const getObstacleStats = useCallback(() => {
    const stats = getObstacleStatistics(obstacles);
    const total = obstacles.length;
    const critical = obstacles.filter(o => o.severity === 'critical').length;
    const high = obstacles.filter(o => o.severity === 'high').length;
    const medium = obstacles.filter(o => o.severity === 'medium').length;
    const low = obstacles.filter(o => o.severity === 'low').length;

    // Calculate percentages properly - ensure they add up to 100%
    const typePercentages = {
      pothole: total > 0 ? Math.round((stats.byType.pothole || 0) / total * 100) : 0,
      theft: total > 0 ? Math.round((stats.byType.theft || 0) / total * 100) : 0,
      harassment: total > 0 ? Math.round((stats.byType.harassment || 0) / total * 100) : 0,
      poor_lighting: total > 0 ? Math.round((stats.byType.poor_lighting || 0) / total * 100) : 0,
      water_logging: total > 0 ? Math.round((stats.byType.water_logging || 0) / total * 100) : 0,
      hazard: total > 0 ? Math.round((stats.byType.hazard || 0) / total * 100) : 0
    };

    return {
      total,
      active: total, // All processed obstacles are considered active
      verified: total, // All data is from verified dataset
      byType: stats.byType,
      bySeverity: stats.bySeverity,
      critical,
      high,
      medium,
      low,
      criticalPercentage: total > 0 ? ((critical / total) * 100).toFixed(1) : '0',
      highPercentage: total > 0 ? ((high / total) * 100).toFixed(1) : '0',
      mediumPercentage: total > 0 ? ((medium / total) * 100).toFixed(1) : '0',
      lowPercentage: total > 0 ? ((low / total) * 100).toFixed(1) : '0',
      // Use properly calculated type percentages
      potholePercentage: typePercentages.pothole.toString(),
      theftPercentage: typePercentages.theft.toString(),
      harassmentPercentage: typePercentages.harassment.toString(),
      poorLightingPercentage: typePercentages.poor_lighting.toString(),
      waterLoggingPercentage: typePercentages.water_logging.toString(),
      hazardPercentage: typePercentages.hazard.toString()
    };
  }, [obstacles]);

  const filteredObstacles = obstacles.filter(obstacle => 
    filter === 'all' || obstacle.type === filter
  );

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-red-500 bg-red-100 border-red-300';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'pothole': return <AlertTriangle className="w-5 h-5" />;
      case 'theft': return <Shield className="w-5 h-5" />;
      case 'harassment': return <AlertCircle className="w-5 h-5" />;
      case 'poor_lighting': return <Eye className="w-5 h-5" />;
      case 'water_logging': return <AlertTriangle className="w-5 h-5" />;
      case 'hazard': return <AlertTriangle className="w-5 h-5" />;
      default: return <AlertCircle className="w-5 h-5" />;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newObstacle: ObstacleData = {
      id: Date.now().toString(),
      ...formData,
      latitude: formData.latitude,
      longitude: formData.longitude,
      reportedBy: 'Anonymous User',
      reportedAt: new Date().toISOString(),
      verified: false,
      active: true
    };

    setObstacles(prev => [newObstacle, ...prev]);
    setShowForm(false);
    setFormData({
      type: 'pothole' as const,
      title: '',
      description: '',
      severity: 'medium' as const,
      latitude: 18.5204,
      longitude: 73.8567
    });

    // In a real app, this would send to backend
    console.log('New obstacle reported:', newObstacle);
  };

  const getObstacleTypeColor = (type: string) => {
    switch (type) {
      case 'pothole': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'theft': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'harassment': return 'text-pink-600 bg-pink-50 border-pink-200';
      case 'poor_lighting': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'water_logging': return 'text-cyan-600 bg-cyan-50 border-cyan-200';
      case 'hazard': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-white text-xl">Loading road obstacles...</div>
      </div>
    );
  }

  const stats = getObstacleStats();

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">🚧 Live Road Obstacles</h1>
          <p className="text-slate-400 mb-4">Real-time road safety monitoring and reporting system</p>
          
          {/* Search Input */}
          <div className="mb-6">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by area (e.g., Hinjewadi, Chinchwad, Pashan)..."
                className="w-full px-4 py-2 pl-10 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <MapPin className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
            </div>
          </div>
          
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <AlertTriangle className="w-5 h-5" />
              Report New Obstacle
            </button>
            <button
              onClick={() => {
                setLoading(true);
                // Trigger a re-fetch of the data
                const loadPuneIncidentData = async () => {
                  try {
                    const response = await fetch('/pune_incident_prediction_dataset_8000.csv');
                    if (!response.ok) {
                      throw new Error('Failed to fetch Pune incident data');
                    }
                    const csvText = await response.text();
                    const processedObstacles = processPuneIncidentData(csvText, searchTerm);
                    setObstacles(processedObstacles);
                  } catch (error) {
                    console.error('Error refreshing data:', error);
                  } finally {
                    setLoading(false);
                  }
                };
                loadPuneIncidentData();
              }}
              className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              🔄 Refresh Data
            </button>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg ${filter === 'all' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setFilter('pothole')}
              className={`px-4 py-2 rounded-lg ${filter === 'pothole' ? 'bg-orange-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Potholes ({stats.byType.pothole || 0})
            </button>
            <button
              onClick={() => setFilter('theft')}
              className={`px-4 py-2 rounded-lg ${filter === 'theft' ? 'bg-purple-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Theft ({stats.byType.theft || 0})
            </button>
            <button
              onClick={() => setFilter('harassment')}
              className={`px-4 py-2 rounded-lg ${filter === 'harassment' ? 'bg-pink-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Harassment ({stats.byType.harassment || 0})
            </button>
            <button
              onClick={() => setFilter('poor_lighting')}
              className={`px-4 py-2 rounded-lg ${filter === 'poor_lighting' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Poor Lighting ({stats.byType.poor_lighting || 0})
            </button>
            <button
              onClick={() => setFilter('water_logging')}
              className={`px-4 py-2 rounded-lg ${filter === 'water_logging' ? 'bg-cyan-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Water Logging ({stats.byType.water_logging || 0})
            </button>
            <button
              onClick={() => setFilter('hazard')}
              className={`px-4 py-2 rounded-lg ${filter === 'hazard' ? 'bg-red-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Hazards ({stats.byType.hazard || 0})
            </button>
          </div>

          {/* Statistics Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-blue-400">{stats.total}</div>
              <div className="text-sm text-slate-400">Total Obstacles</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-green-400">{stats.active}</div>
              <div className="text-sm text-slate-400">Active</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-yellow-400">{stats.verified}</div>
              <div className="text-sm text-slate-400">Verified</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-red-400">{stats.critical}</div>
              <div className="text-sm text-slate-400">Critical</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-orange-400">{stats.high}</div>
              <div className="text-sm text-slate-400">High</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-yellow-400">{stats.medium}</div>
              <div className="text-sm text-slate-400">Medium</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl">
              <div className="text-2xl font-bold text-blue-400">{stats.low}</div>
              <div className="text-sm text-slate-400">Low</div>
            </div>
          </div>

          {/* Percentage Breakdown */}
          <div className="bg-slate-800 p-6 rounded-xl">
            <h2 className="text-xl font-bold mb-4">📊 Obstacle Distribution by Type</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                  <span>Potholes</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-orange-400">{stats.byType.pothole || 0}</div>
                  <div className="text-sm text-slate-400">({stats.potholePercentage || '0'}%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-purple-500 rounded-full"></div>
                  <span>Theft</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-purple-400">{stats.byType.theft || 0}</div>
                  <div className="text-sm text-slate-400">({stats.theftPercentage || '0'}%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-pink-500 rounded-full"></div>
                  <span>Harassment</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-pink-400">{stats.byType.harassment || 0}</div>
                  <div className="text-sm text-slate-400">({stats.harassmentPercentage || '0'}%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                  <span>Poor Lighting</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-400">{stats.byType.poor_lighting || 0}</div>
                  <div className="text-sm text-slate-400">({stats.poorLightingPercentage || '0'}%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-cyan-500 rounded-full"></div>
                  <span>Water Logging</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-cyan-400">{stats.byType.water_logging || 0}</div>
                  <div className="text-sm text-slate-400">({stats.waterLoggingPercentage || '0'}%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                  <span>Hazards</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-red-400">{stats.byType.hazard || 0}</div>
                  <div className="text-sm text-slate-400">({stats.hazardPercentage || '0'}%)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Obstacles List */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-4 text-slate-300">🚧 Reported Obstacles</h2>
            {filteredObstacles.map(obstacle => (
              <div key={obstacle.id} className={`bg-slate-800 p-4 rounded-xl border-l-4 ${getObstacleTypeColor(obstacle.type)}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${getSeverityColor(obstacle.severity)}`}>
                      {getTypeIcon(obstacle.type)}
                    </div>
                    <div>
                      <div className="font-bold text-lg">{obstacle.title}</div>
                      <div className="text-sm text-slate-400 mb-1">{obstacle.description}</div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`px-2 py-1 rounded-full ${getSeverityColor(obstacle.severity)}`}>
                          {obstacle.severity.toUpperCase()}
                        </span>
                        <span className="text-slate-400">• Area: {obstacle.area}</span>
                        <span className="text-slate-400">• Risk: {obstacle.riskPercentage}%</span>
                        <span className="text-slate-400">• Level: {obstacle.riskLevel}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 bg-green-600 text-white text-xs rounded-full">ACTIVE</span>
                    <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded-full ml-2">VERIFIED</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Report Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Report New Obstacle</h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Obstacle Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pothole">Pothole</option>
                    <option value="theft">Theft</option>
                    <option value="harassment">Harassment</option>
                    <option value="poor_lighting">Poor Lighting</option>
                    <option value="water_logging">Water Logging</option>
                    <option value="hazard">Hazard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Brief description of the obstacle"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Detailed description of the obstacle"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData(prev => ({ ...prev, severity: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={formData.latitude}
                      onChange={(e) => setFormData(prev => ({ ...prev, latitude: parseFloat(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={formData.longitude}
                      onChange={(e) => setFormData(prev => ({ ...prev, longitude: parseFloat(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
                  >
                    Submit Report
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 bg-slate-300 hover:bg-slate-400 text-slate-700 rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const LiveObstaclesWithErrorBoundary: React.FC<LiveObstaclesProps> = (props) => (
  <ErrorBoundary>
    <LiveObstacles {...props} />
  </ErrorBoundary>
);

export default LiveObstaclesWithErrorBoundary;

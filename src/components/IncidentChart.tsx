import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter } from 'recharts';

interface IncidentData {
  Area: string;
  Latitude: number;
  Longitude: number;
  Traffic_Level: string;
  Lighting: string;
  Road_Condition: string;
  Construction: string;
  Population_Density: string;
  Weather: string;
  Time_Period: string;
  Accident_History: string;
  Distance_km: number;
  Incident_Risk_Percentage: number;
  Incident_Risk_Level: string;
}

const COLORS = {
  High: '#ef4444',
  Moderate: '#f59e0b',
  Low: '#10b981',
  Average: '#6b7280',
  Good: '#22c55e',
  Poor: '#f97316',
  Clear: '#e5e7eb',
  Cloudy: '#9ca3af',
  Foggy: '#6b7280',
  Rainy: '#3b82f6'
};

const IncidentChart: React.FC = () => {
  const [data, setData] = useState<IncidentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChart, setSelectedChart] = useState<'risk' | 'factors' | 'timeline' | 'distribution'>('risk');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadCSVData();
  }, []);

  const loadCSVData = () => {
    setLoading(true);
    fetch('/pune_incident_prediction_dataset_8000.csv')
      .then(response => response.text())
      .then(csvText => {
        const lines = csvText.split('\n');
        const headers = lines[0].split(',');
        const parsedData: IncidentData[] = [];
        
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',');
          if (values.length === headers.length) {
            const incident: IncidentData = {
              Area: values[0]?.trim() || '',
              Latitude: parseFloat(values[1]) || 0,
              Longitude: parseFloat(values[2]) || 0,
              Traffic_Level: values[3]?.trim() || '',
              Lighting: values[4]?.trim() || '',
              Road_Condition: values[5]?.trim() || '',
              Construction: values[6]?.trim() || '',
              Population_Density: values[7]?.trim() || '',
              Weather: values[8]?.trim() || '',
              Time_Period: values[9]?.trim() || '',
              Accident_History: values[10]?.trim() || '',
              Distance_km: parseFloat(values[11]) || 0,
              Incident_Risk_Percentage: parseFloat(values[12]) || 0,
              Incident_Risk_Level: values[13]?.trim() || ''
            };
            parsedData.push(incident);
          }
        }
        
        setData(parsedData);
        setLoading(false);
        console.log(`Loaded ${parsedData.length} incident records`);
      })
      .catch(error => {
        console.error('Error loading CSV:', error);
        setLoading(false);
      });
  };

  const getRiskLevelData = () => {
    const riskCounts = data.reduce((acc, incident) => {
      acc[incident.Incident_Risk_Level] = (acc[incident.Incident_Risk_Level] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(riskCounts).map(([level, count]) => ({
      name: level,
      count,
      percentage: ((count / data.length) * 100).toFixed(1)
    }));
  };

  interface WeatherStats {
  total: number;
  highRisk: number;
  avgRisk: number;
}

interface TrafficStats {
  total: number;
  avgRisk: number;
  distances: number[];
}

interface TimeStats {
  total: number;
  avgRisk: number;
  highRisk: number;
}

const getWeatherImpactData = () => {
    const weatherRisk = data.reduce((acc: Record<string, WeatherStats>, incident) => {
      if (!acc[incident.Weather]) {
        acc[incident.Weather] = { total: 0, highRisk: 0, avgRisk: 0 };
      }
      acc[incident.Weather].total += 1;
      acc[incident.Weather].highRisk += incident.Incident_Risk_Level === 'High' ? 1 : 0;
      acc[incident.Weather].avgRisk += incident.Incident_Risk_Percentage;
      return acc;
    }, {});

    return Object.entries(weatherRisk).map(([weather, stats]) => ({
      weather,
      totalIncidents: stats.total,
      highRiskIncidents: stats.highRisk,
      avgRiskPercentage: (stats.avgRisk / stats.total).toFixed(1),
      highRiskPercentage: ((stats.highRisk / stats.total) * 100).toFixed(1)
    }));
  };

  const getTrafficLevelData = () => {
    const trafficRisk = data.reduce((acc: Record<string, TrafficStats>, incident) => {
      if (!acc[incident.Traffic_Level]) {
        acc[incident.Traffic_Level] = { total: 0, avgRisk: 0, distances: [] };
      }
      acc[incident.Traffic_Level].total += 1;
      acc[incident.Traffic_Level].avgRisk += incident.Incident_Risk_Percentage;
      acc[incident.Traffic_Level].distances.push(incident.Distance_km);
      return acc;
    }, {});

    return Object.entries(trafficRisk).map(([traffic, stats]) => ({
      traffic,
      totalIncidents: stats.total,
      avgRiskPercentage: (stats.avgRisk / stats.total).toFixed(1),
      avgDistance: (stats.distances.reduce((a: number, b: number) => a + b, 0) / stats.distances.length).toFixed(2)
    }));
  };

  const getTimeBasedData = () => {
    const timeRisk = data.reduce((acc: Record<string, TimeStats>, incident) => {
      if (!acc[incident.Time_Period]) {
        acc[incident.Time_Period] = { total: 0, avgRisk: 0, highRisk: 0 };
      }
      acc[incident.Time_Period].total += 1;
      acc[incident.Time_Period].avgRisk += incident.Incident_Risk_Percentage;
      acc[incident.Time_Period].highRisk += incident.Incident_Risk_Level === 'High' ? 1 : 0;
      return acc;
    }, {});

    return Object.entries(timeRisk).map(([time, stats]) => ({
      time,
      totalIncidents: stats.total,
      avgRiskPercentage: (stats.avgRisk / stats.total).toFixed(1),
      highRiskPercentage: ((stats.highRisk / stats.total) * 100).toFixed(1)
    }));
  };

  const getScatterData = () => {
    return data.map(incident => ({
      distance: incident.Distance_km,
      risk: incident.Incident_Risk_Percentage,
      area: incident.Area,
      riskLevel: incident.Incident_Risk_Level
    }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/csv') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const lines = text.split('\n');
        const headers = lines[0].split(',');
        const parsedData: IncidentData[] = [];
        
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',');
          if (values.length === headers.length) {
            const incident: IncidentData = {
              Area: values[0]?.trim() || '',
              Latitude: parseFloat(values[1]) || 0,
              Longitude: parseFloat(values[2]) || 0,
              Traffic_Level: values[3]?.trim() || '',
              Lighting: values[4]?.trim() || '',
              Road_Condition: values[5]?.trim() || '',
              Construction: values[6]?.trim() || '',
              Population_Density: values[7]?.trim() || '',
              Weather: values[8]?.trim() || '',
              Time_Period: values[9]?.trim() || '',
              Accident_History: values[10]?.trim() || '',
              Distance_km: parseFloat(values[11]) || 0,
              Incident_Risk_Percentage: parseFloat(values[12]) || 0,
              Incident_Risk_Level: values[13]?.trim() || ''
            };
            parsedData.push(incident);
          }
        }
        
        setData(parsedData);
        console.log(`Loaded ${parsedData.length} incident records from uploaded file`);
      };
      reader.readAsText(file);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-white text-xl">Loading incident data...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">📊 Pune Incident Prediction Analysis</h1>
          <p className="text-slate-400 mb-4">Comprehensive analysis of {data.length} incident records</p>
          
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              📁 Upload CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={loadCSVData}
              className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              🔄 Reload Dataset
            </button>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setSelectedChart('risk')}
              className={`px-4 py-2 rounded-lg ${selectedChart === 'risk' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Risk Levels
            </button>
            <button
              onClick={() => setSelectedChart('factors')}
              className={`px-4 py-2 rounded-lg ${selectedChart === 'factors' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Risk Factors
            </button>
            <button
              onClick={() => setSelectedChart('timeline')}
              className={`px-4 py-2 rounded-lg ${selectedChart === 'timeline' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Timeline Analysis
            </button>
            <button
              onClick={() => setSelectedChart('distribution')}
              className={`px-4 py-2 rounded-lg ${selectedChart === 'distribution' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'}`}
            >
              Distribution
            </button>
          </div>
        </div>

        {selectedChart === 'risk' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">📊 Incident Risk Level Distribution</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getRiskLevelData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">🥧 Risk Level Percentage</h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={getRiskLevelData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {getRiskLevelData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {selectedChart === 'factors' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">🌤️ Weather Impact on Risk</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getWeatherImpactData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="weather" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                  <Bar dataKey="avgRiskPercentage" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">🚦 Traffic Level Impact</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getTrafficLevelData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="traffic" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                  <Bar dataKey="avgRiskPercentage" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {selectedChart === 'timeline' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">⏰ Time-Based Risk Analysis</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={getTimeBasedData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="time" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                  <Line type="monotone" dataKey="avgRiskPercentage" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">📍 Distance vs Risk Scatter</h2>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="distance" stroke="#9ca3af" />
                  <YAxis dataKey="risk" stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                  <Scatter data={getScatterData()} fill="#ef4444" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {selectedChart === 'distribution' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">🚦 Traffic Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={getTrafficLevelData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="totalIncidents"
                  >
                    {getTrafficLevelData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#ef4444', '#f59e0b', '#10b981'][index % 3]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">🌤️ Weather Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={getWeatherImpactData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="totalIncidents"
                  >
                    {getWeatherImpactData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.weather as keyof typeof COLORS] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">⏰ Time Period Distribution</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={getTimeBasedData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="totalIncidents"
                  >
                    {getTimeBasedData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b'][index % 3]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none' }}
                    labelStyle={{ color: '#f3f4f6' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="mt-8 bg-slate-800 p-6 rounded-xl">
          <h2 className="text-xl font-bold mb-4">📋 Data Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-700 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-400">{data.length}</div>
              <div className="text-sm text-slate-400">Total Incidents</div>
            </div>
            <div className="bg-slate-700 p-4 rounded-lg">
              <div className="text-2xl font-bold text-red-400">
                {data.filter(d => d.Incident_Risk_Level === 'High').length}
              </div>
              <div className="text-sm text-slate-400">High Risk</div>
            </div>
            <div className="bg-slate-700 p-4 rounded-lg">
              <div className="text-2xl font-bold text-yellow-400">
                {(data.reduce((sum, d) => sum + d.Incident_Risk_Percentage, 0) / data.length).toFixed(1)}%
              </div>
              <div className="text-sm text-slate-400">Avg Risk %</div>
            </div>
            <div className="bg-slate-700 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-400">
                {(data.reduce((sum, d) => sum + d.Distance_km, 0) / data.length).toFixed(1)} km
              </div>
              <div className="text-sm text-slate-400">Avg Distance</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncidentChart;

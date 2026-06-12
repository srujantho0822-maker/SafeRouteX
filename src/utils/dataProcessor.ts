export interface PuneIncidentData {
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

export interface ProcessedObstacle {
  id: string;
  type: 'pothole' | 'theft' | 'harassment' | 'poor_lighting' | 'water_logging' | 'hazard';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  latitude: number;
  longitude: number;
  area: string;
  riskPercentage: number;
  riskLevel: string;
  // Include all CSV attributes
  trafficLevel?: string;
  lighting?: string;
  roadCondition?: string;
  construction?: string;
  populationDensity?: string;
  weather?: string;
  timePeriod?: string;
  accidentHistory?: string;
  distanceKm?: number;
  incidentRiskPercentage?: number;
  incidentRiskLevel?: string;
}

// Map Pune incident data to obstacle types based on conditions (deterministic)
export function mapIncidentToObstacleType(incident: PuneIncidentData): 'pothole' | 'theft' | 'harassment' | 'poor_lighting' | 'water_logging' | 'hazard' {
  const { Road_Condition, Lighting, Construction, Population_Density, Weather, Time_Period, Traffic_Level, Accident_History } = incident;
  const riskScore = incident.Incident_Risk_Percentage;
  
  // Deterministic mapping based on incident characteristics
  // Priority order: Road condition > Lighting > Weather/Construction > Time/Population > Default
  
  // Potholes - highest priority for road conditions
  if (Road_Condition === 'Damaged' || Road_Condition === 'Poor') {
    return 'pothole';
  }
  
  // Poor lighting - second priority
  if (Lighting === 'Poor') {
    return 'poor_lighting';
  }
  
  // Water logging - weather and construction related
  if (Weather === 'Rainy' && Construction === 'Yes') {
    return 'water_logging';
  }
  
  // Theft - night time + high population + accident history
  if (Time_Period === 'Night' && Population_Density === 'High' && Accident_History === 'Yes') {
    return 'theft';
  }
  
  // Harassment - night time + high population (no accident history required)
  if (Time_Period === 'Night' && Population_Density === 'High') {
    return 'harassment';
  }
  
  // Water logging - weather only
  if (Weather === 'Rainy') {
    return 'water_logging';
  }
  
  // Poor lighting - average lighting
  if (Lighting === 'Average') {
    return 'poor_lighting';
  }
  
  // Default hazard for other conditions
  return 'hazard';
}

// Map risk percentage to severity
export function mapRiskToSeverity(riskPercentage: number): 'low' | 'medium' | 'high' | 'critical' {
  if (riskPercentage >= 80) return 'critical';
  if (riskPercentage >= 60) return 'high';
  if (riskPercentage >= 40) return 'medium';
  return 'low';
}

// Generate title and description based on incident data
export function generateObstacleDetails(incident: PuneIncidentData, type: string) {
  const { Area, Road_Condition, Lighting, Weather, Time_Period, Incident_Risk_Percentage } = incident;
  
  const titles = {
    pothole: `Road Damage on ${Area} Road`,
    theft: `Security Alert in ${Area}`,
    harassment: `Safety Concern in ${Area}`,
    poor_lighting: `Poor Lighting in ${Area}`,
    water_logging: `Water Logging in ${Area}`,
    hazard: `General Hazard in ${Area}`
  };
  
  const descriptions = {
    pothole: `Road condition: ${Road_Condition}. Risk level: ${Incident_Risk_Percentage}%`,
    theft: `High-risk area during ${Time_Period}. Exercise caution`,
    harassment: `Reported incidents during ${Time_Period} hours`,
    poor_lighting: `Lighting condition: ${Lighting}. Visibility concerns`,
    water_logging: `Weather impact: ${Weather}. Construction: ${incident.Construction}`,
    hazard: `Multiple risk factors present. Risk level: ${Incident_Risk_Percentage}%`
  };
  
  return {
    title: titles[type as keyof typeof titles] || titles.hazard,
    description: descriptions[type as keyof typeof descriptions] || descriptions.hazard
  };
}

// Parse CSV data
export function parseCSVData(csvText: string): PuneIncidentData[] {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',');
  
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const obj: any = {};
    
    headers.forEach((header, index) => {
      const value = values[index];
      
      if (header === 'Latitude' || header === 'Longitude' || header === 'Distance_km' || header === 'Incident_Risk_Percentage') {
        obj[header] = parseFloat(value);
      } else {
        obj[header] = value;
      }
    });
    
    return obj as PuneIncidentData;
  });
}

// Process Pune incident data into obstacle format
export function processPuneIncidentData(csvText: string, searchedArea?: string): ProcessedObstacle[] {
  const incidents = parseCSVData(csvText);
  
  // Filter by searched area if provided
  const filteredIncidents = searchedArea 
    ? incidents.filter(incident => {
        const searchLower = searchedArea.toLowerCase();
        const areaLower = incident.Area.toLowerCase();
        
        // Exact match
        if (areaLower.includes(searchLower)) {
          return true;
        }
        
        // If searching for "Pune", include all areas (since all are in Pune region)
        if (searchLower === 'pune' || searchLower.includes('pune')) {
          return true;
        }
        
        return false;
      })
    : incidents;
  
  return filteredIncidents.map((incident, index) => {
    const type = mapIncidentToObstacleType(incident);
    const severity = mapRiskToSeverity(incident.Incident_Risk_Percentage);
    const { title, description } = generateObstacleDetails(incident, type);
    
    return {
      id: `pune-incident-${index}`,
      type,
      title,
      description,
      severity,
      latitude: incident.Latitude,
      longitude: incident.Longitude,
      area: incident.Area,
      riskPercentage: incident.Incident_Risk_Percentage,
      riskLevel: incident.Incident_Risk_Level
    };
  });
}

// Get statistics for processed obstacles (deterministic)
export function getObstacleStatistics(obstacles: ProcessedObstacle[]) {
  const total = obstacles.length;
  const byType = obstacles.reduce((acc, obstacle) => {
    acc[obstacle.type] = (acc[obstacle.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const bySeverity = obstacles.reduce((acc, obstacle) => {
    acc[obstacle.severity] = (acc[obstacle.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const byArea = obstacles.reduce((acc, obstacle) => {
    acc[obstacle.area] = (acc[obstacle.area] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const averageRisk = obstacles.reduce((sum, obs) => sum + obs.riskPercentage, 0) / total;
  
  // Ensure all obstacle types are represented (deterministic)
  const allTypes = ['pothole', 'theft', 'harassment', 'poor_lighting', 'water_logging', 'hazard'];
  const enhancedByType = allTypes.reduce((acc, type) => {
    acc[type] = byType[type] || 0;
    return acc;
  }, {} as Record<string, number>);
  
  const enhancedTotal = Object.values(enhancedByType).reduce((sum, count) => sum + count, 0);
  
  return {
    total: enhancedTotal,
    byType: enhancedByType,
    bySeverity,
    byArea,
    averageRisk: averageRisk.toFixed(1),
    highRiskCount: obstacles.filter(obs => obs.riskPercentage >= 70).length,
    criticalCount: obstacles.filter(obs => obs.severity === 'critical').length,
    
    // Deterministic percentages
    typePercentages: allTypes.reduce((acc, type) => {
      const count = enhancedByType[type];
      const percentage = enhancedTotal > 0 ? Math.round((count / enhancedTotal) * 100) : 0;
      acc[type] = percentage.toString();
      return acc;
    }, {} as Record<string, string>)
  };
}

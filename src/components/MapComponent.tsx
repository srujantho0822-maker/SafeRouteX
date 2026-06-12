import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Incident, SafetyHub, CrimePoint, SafetyAudit } from '../types';
import { SAFETY_DATA, HISTORICAL_CRIMES } from '../data';
import { Shield, AlertTriangle, User, Camera, Phone, Info, Navigation, Siren, Star, Car, Zap, X } from 'lucide-react';
import ReactDOMServer from 'react-dom/server';

// Fix for default marker icons in Leaflet with React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom markers using Lucide icons
const createIcon = (color: string, Icon: any, bgColor: string = 'white') => {
  return L.divIcon({
    html: ReactDOMServer.renderToString(
      <div style={{ color, backgroundColor: bgColor }} className="p-1 rounded-lg border border-slate-200 shadow-sm shadow-slate-100 flex items-center justify-center">
        <Icon size={16} />
      </div>
    ),
    className: 'custom-div-icon',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
};

const policeIcon = L.divIcon({
  html: ReactDOMServer.renderToString(
    <div className="flex flex-col items-center group">
      <div className="bg-[#6b4e2d] w-7 h-7 rounded-md shadow-md flex items-center justify-center border border-white/20 relative">
        {/* Cap-like detail */}
        <div className="absolute top-1.5 w-3.5 h-0.5 bg-white/40 rounded-full"></div>
        <User size={18} className="text-white mt-1" strokeWidth={2.5} />
      </div>
      <div className="w-1 h-1.5 bg-[#6b4e2d] -mt-[1px] shadow-sm rounded-b-full"></div>
    </div>
  ),
  className: 'custom-police-icon',
  iconSize: [28, 34],
  iconAnchor: [14, 34],
  popupAnchor: [0, -32],
});

const ngoIcon = L.divIcon({
  html: ReactDOMServer.renderToString(
    <div className="bg-emerald-600 p-2 rounded-full border-2 border-white shadow-lg text-white transform hover:scale-110 transition-transform">
      <Shield size={16} />
    </div>
  ),
  className: 'custom-ngo-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const yellowIcon = createIcon('#d97706', AlertTriangle, '#fef3c7'); // Amber/Yellow
const redIcon = createIcon('#dc2626', Shield, '#fee2e2'); // Red
const userIcon = L.divIcon({
  html: ReactDOMServer.renderToString(
    <div className="relative">
      {/* Pulsing circle effect */}
      <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-75"></div>
      {/* Outer circle */}
      <div className="absolute inset-0 bg-blue-500 rounded-full animate-pulse opacity-50 scale-150"></div>
      {/* Main marker */}
      <div className="relative bg-blue-600 w-8 h-8 rounded-full flex items-center justify-center border-3 border-white shadow-lg shadow-blue-500/50">
        <User size={16} className="text-white" strokeWidth={2.5} />
      </div>
      {/* Center dot */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full"></div>
    </div>
  ),
  className: 'custom-user-location-icon',
  iconSize: [48, 48],
  iconAnchor: [24, 24],
  popupAnchor: [0, -20],
});
const auditIcon = createIcon('#059669', Star, '#ecfdf5'); // Emerald Audit

const sosIcon = L.divIcon({
  html: ReactDOMServer.renderToString(
    <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center pulse-sos border-2 border-white shadow-2xl">
      <Siren size={20} className="text-white" />
    </div>
  ),
  className: '',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

interface MapComponentProps {
  userLocation: { lat: number; lng: number } | null;
  source: { lat: number; lng: number } | null;
  incidents: Incident[];
  hubs?: SafetyHub[];
  activeRoute: { lat: number; lng: number }[] | null;
  onMapClick?: (lat: number, lng: number, type?: 'source' | 'destination') => void;
  destination: { lat: number; lng: number } | null;
  showPolice?: boolean;
  showNgo?: boolean;
  isAgentView?: boolean;
  isVerifiedDriver?: boolean;
  safetyAudits?: SafetyAudit[];
  sosAlerts?: { userId: string, location: { lat: number | null, lng: number | null }, userName?: string, emergencyContacts?: string[] }[];
  activeUsers?: { id: string, userName: string, location: { lat: number | null, lng: number | null }, safetyScore: number }[];
  focusLocation?: { lat: number; lng: number } | null;
  driverLocation?: { lat: number; lng: number } | null;
  passengerLocation?: { lat: number; lng: number } | null;
  onDeleteIncident?: (id: string) => void;
  liveObstacles?: any[];
}

function MapUpdater({ center, zoom, activeRoute }: { center: { lat: number; lng: number } | null, zoom: number, activeRoute?: { lat: number; lng: number }[] | null }) {
  const map = useMap();
  useEffect(() => {
    // Disable rotation and ensure map stays north-facing
    if (map.options.zoomControl) {
      map.options.zoomControl = false;
    }
    
    if (activeRoute && activeRoute.length > 0) {
      const validPoints = activeRoute.filter(p => !isNaN(p.lat) && !isNaN(p.lng));
      if (validPoints.length > 0) {
        const bounds = L.latLngBounds(validPoints.map(p => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [50, 50], animate: false });
      }
    } else if (center && !isNaN(center.lat) && !isNaN(center.lng)) {
      map.setView([center.lat, center.lng], zoom, { animate: false });
    }
    
    // Ensure map doesn't rotate by setting max bounds and preventing world copy
    map.setMaxBounds([[ -90, -180], [ 90, 180 ]]);
  }, [center?.lat, center?.lng, map, zoom, activeRoute]);
  return null;
}

function MapEvents({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapComponent({ 
  userLocation, 
  source, 
  incidents, 
  hubs = [],
  activeRoute, 
  onMapClick, 
  destination,
  showPolice = false,
  showNgo = false,
  isAgentView = false,
  isVerifiedDriver = false,
  safetyAudits = [],
  sosAlerts = [],
  activeUsers = [],
  focusLocation,
  driverLocation,
  passengerLocation,
  onDeleteIncident,
  liveObstacles = []
}: MapComponentProps) {
  const [clickCoords, setClickCoords] = useState<{ lat: number; lng: number } | null>(null);
  const visibleRoute = activeRoute?.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng)) ?? [];
  
  // Group crimes by small clusters to create "Safety Clouds"
  const safetyClouds = (() => {
    const clouds: { lat: number; lng: number; count: number }[] = [];
    const radius = 0.005; // ~500m area for clustering

    HISTORICAL_CRIMES.forEach(crime => {
      const existingCloud = clouds.find(c => 
        Math.abs(c.lat - crime.location.lat) < radius && 
        Math.abs(c.lng - crime.location.lng) < radius
      );
      if (existingCloud) {
        existingCloud.count++;
      } else {
        clouds.push({ ...crime.location, count: 1 });
      }
    });

    return clouds.filter(c => c.count >= 5);
  })();

  return (
    <MapContainer 
      center={userLocation ? [userLocation.lat, userLocation.lng] : [18.5204, 73.8567]} 
      zoom={14} 
      className="h-full w-full outline-none"
      zoomControl={false}
      worldCopyJump={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <MapUpdater 
        center={focusLocation || source || userLocation} 
        zoom={focusLocation ? 16 : 14} 
        activeRoute={activeRoute} 
      />
      <MapEvents onMapClick={(lat, lng) => setClickCoords({ lat, lng })} />

      {clickCoords && (
        <Popup position={[clickCoords.lat, clickCoords.lng]} onClose={() => setClickCoords(null)}>
          <div className="font-sans p-2 min-w-[150px]">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Map Action</p>
            <div className="flex flex-col gap-2">
              <button 
                onClick={() => {
                  onMapClick?.(clickCoords.lat, clickCoords.lng, 'source');
                  setClickCoords(null);
                }}
                className="w-full bg-blue-600 text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
              >
                <Navigation size={12} /> Set as Start
              </button>
              <button 
                onClick={() => {
                  onMapClick?.(clickCoords.lat, clickCoords.lng, 'destination');
                  setClickCoords(null);
                }}
                className="w-full bg-slate-900 text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
              >
                <Zap size={12} /> Set as End
              </button>
            </div>
          </div>
        </Popup>
      )}

      {/* User Location */}
      {userLocation && (
        <>
          {/* Accuracy circle */}
          <Circle 
            center={[userLocation.lat, userLocation.lng]} 
            radius={50} // 50 meter radius circle
            fillColor="#3b82f6" 
            fillOpacity={0.1} 
            color="#3b82f6" 
            weight={2}
            opacity={0.3}
          />
          {/* User location marker */}
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>
              <div className="text-center p-2">
                <div className="font-bold text-blue-600 mb-1">📍 Your Current Location</div>
                <div className="text-xs text-slate-600">
                  Lat: {userLocation.lat.toFixed(6)}<br/>
                  Lng: {userLocation.lng.toFixed(6)}
                </div>
                <div className="text-xs text-green-600 mt-1 font-medium">
                  ✓ Location Active
                </div>
              </div>
            </Popup>
          </Marker>
        </>
      )}

      {/* Driver Location (shown to passenger) */}
      {driverLocation && (
        <Marker position={[driverLocation.lat, driverLocation.lng]} icon={createIcon('#4f46e5', Car, '#eef2ff')}>
          <Popup>
            <div className="font-sans p-1">
              <h3 className="font-bold text-slate-900 text-sm">Your Driver</h3>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Live Tracking</p>
            </div>
          </Popup>
        </Marker>
      )}

      {/* Passenger Location (shown to driver) */}
      {passengerLocation && (
        <Marker position={[passengerLocation.lat, passengerLocation.lng]} icon={createIcon('#10b981', User, '#ecfdf5')}>
          <Popup>
            <div className="font-sans p-1">
              <h3 className="font-bold text-slate-900 text-sm">Your Passenger</h3>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Live Tracking</p>
            </div>
          </Popup>
        </Marker>
      )}
      
      {/* Active Users (Community Watch for Agents) */}
      {isAgentView && activeUsers.map(u => u.location && u.location.lat != null && u.location.lng != null && (
        <Marker key={u.id} position={[u.location.lat, u.location.lng]} icon={createIcon('#2563eb', User, '#dbeafe')}>
           <Popup>
             <div className="font-sans min-w-[140px] p-2">
                <div className="flex items-center gap-2 mb-2">
                   <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                   <p className="text-xs font-bold text-slate-900">{u.userName || 'Anonymous citizen'}</p>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                   <p className="text-[9px] text-slate-400 uppercase font-black mb-1">Safety Score</p>
                   <p className={`text-sm font-black ${u.safetyScore >= 80 ? 'text-emerald-600' : u.safetyScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                     {u.safetyScore || 100}%
                   </p>
                </div>
             </div>
           </Popup>
        </Marker>
      ))}

      {/* SOS Alerts */}
      {sosAlerts.map((sos, i) => sos.location && sos.location.lat != null && sos.location.lng != null && (
        <React.Fragment key={`sos-${sos.userId}-${i}`}>
          <Circle 
            center={[sos.location.lat, sos.location.lng]}
            radius={300}
            pathOptions={{ fillColor: '#dc2626', color: '#dc2626', fillOpacity: 0.3, weight: 2, dashArray: '5, 5' }}
          />
          <Marker position={[sos.location.lat, sos.location.lng]} icon={sosIcon}>
            <Popup>
               <div className="font-sans min-w-[180px] p-2 space-y-3">
                 <div className="flex items-center gap-2 text-red-600">
                    <Siren size={18} className="animate-pulse" />
                    <h3 className="font-black uppercase text-sm tracking-tighter">Emergency SOS</h3>
                 </div>
                 <div className="border-t border-slate-100 pt-2 space-y-1">
                    <p className="text-xs font-bold">{sos.userName || 'Citizen'}</p>
                    <div className="bg-slate-50 p-2 rounded-lg">
                       <p className="text-[10px] text-slate-500 font-bold uppercase mb-1 underline">Emergency Buddies</p>
                       {sos.emergencyContacts?.map((email, ei) => (
                         <p key={ei} className="text-[10px] font-medium">{email}</p>
                       ))}
                    </div>
                 </div>
               </div>
            </Popup>
          </Marker>
        </React.Fragment>
      ))}

      {/* Safety Clouds */}
      {safetyClouds.map((cloud, i) => (
        <Circle 
          key={`cloud-${i}`}
          center={[cloud.lat, cloud.lng]}
          radius={500}
          pathOptions={{ fillColor: '#ef4444', color: 'transparent', fillOpacity: 0.15 }}
        />
      ))}

      {/* Source (if explicitly set) */}
      {source && (
        <Marker position={[source.lat, source.lng]} icon={createIcon('#2563eb', Navigation)}>
          <Popup>
            <div className="font-sans p-1">
              <h3 className="font-bold text-slate-900 text-sm">Start Point</h3>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Origin</p>
            </div>
          </Popup>
        </Marker>
      )}

      {/* Destination */}
      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={createIcon('#0f172a', Camera)}>
          <Popup>
            <div className="font-sans p-1">
              <h3 className="font-bold text-slate-900 text-sm">Destination</h3>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">End Point</p>
            </div>
          </Popup>
        </Marker>
      )}

      {/* Route */}
      {visibleRoute.length > 1 && (
        <Polyline 
          positions={visibleRoute.map(p => [p.lat, p.lng])} 
          color={isVerifiedDriver ? "#4f46e5" : "#10b981"} 
          weight={isVerifiedDriver ? 6 : 5} 
          opacity={0.8}
          lineJoin="round"
        />
      )}

      {/* Safety Hubs */}
      {[...SAFETY_DATA, ...hubs].filter(hub => (hub.type === 'police' && (showPolice || isAgentView)) || (hub.type === 'ngo' && (showNgo || isAgentView))).map((hub, i) => (
        <Marker 
          key={i} 
          position={[hub.location.lat, hub.location.lng]} 
          icon={hub.type === 'police' ? policeIcon : ngoIcon}
        >
          <Popup>
            <div className="font-sans min-w-[180px] p-1">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${hub.type === 'police' ? 'bg-[#6b4e2d] text-white' : 'bg-emerald-600 text-white'}`}>
                  <Shield size={14} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-[11px] leading-tight uppercase">{hub.name}</h3>
                  <p className="text-[8px] text-slate-500 font-bold tracking-widest uppercase">{hub.city} • {hub.type}</p>
                </div>
              </div>
              
              <div className="bg-slate-50 rounded-lg p-2 mb-3 border border-slate-100">
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="text-slate-400 font-bold uppercase">Hotline</span>
                  <span className="font-black text-slate-700 font-mono">{hub.phoneNumber}</span>
                </div>
              </div>
              
              <a 
                href={`tel:${hub.phoneNumber}`}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg ${hub.type === 'police' ? 'bg-[#6b4e2d] text-white shadow-[#6b4e2d]/20 hover:bg-[#523b22]' : 'bg-emerald-600 text-white shadow-emerald-500/20 hover:bg-emerald-700'}`}
              >
                <Phone size={12} /> Contact Now
              </a>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Safety Audits (SafetiPin) */}
      {safetyAudits.map((audit, i) => (
        <Marker 
          key={`audit-${i}`} 
          position={[audit.location.lat, audit.location.lng]} 
          icon={auditIcon}
        >
          <Popup>
            <div className="font-sans min-w-[150px] p-2 space-y-2">
               <h3 className="text-xs font-black uppercase tracking-tighter text-emerald-800">Safety Audit</h3>
               <div className="grid grid-cols-2 gap-2">
                  <div className="bg-emerald-50 p-1.5 rounded">
                     <p className="text-[8px] text-emerald-600 uppercase font-bold">Lighting</p>
                     <p className="text-xs font-black text-emerald-900">{audit.ratings.lighting}/5</p>
                  </div>
                  <div className="bg-emerald-50 p-1.5 rounded">
                     <p className="text-[8px] text-emerald-600 uppercase font-bold">Visibility</p>
                     <p className="text-xs font-black text-emerald-900">{audit.ratings.visibility}/5</p>
                  </div>
                  <div className="bg-emerald-50 p-1.5 rounded">
                     <p className="text-[8px] text-emerald-600 uppercase font-bold">Crowd</p>
                     <p className="text-xs font-black text-emerald-900">{audit.ratings.crowd}/5</p>
                  </div>
                  <div className="bg-emerald-50 p-1.5 rounded">
                     <p className="text-[8px] text-emerald-600 uppercase font-bold">Openness</p>
                     <p className="text-xs font-black text-emerald-900">{audit.ratings.openness}/5</p>
                  </div>
               </div>
               <div className="pt-2 border-t border-emerald-100 flex items-center justify-between">
                  <span className="text-[9px] text-slate-400 font-bold uppercase">SafetiPin Score</span>
                  <span className="text-xs font-black text-emerald-600">
                    {Math.round((audit.ratings.lighting + audit.ratings.visibility + audit.ratings.crowd + audit.ratings.openness) / 4 * 20)}%
                  </span>
               </div>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Live Obstacles */}
      {liveObstacles.filter(obstacle => obstacle && obstacle.lat && obstacle.lon).map((obstacle) => (
        <Marker 
          key={obstacle.id || `obstacle-${Math.random()}`} 
          position={[obstacle.lat, obstacle.lon]} 
          icon={createIcon(
            (obstacle.severity || 1) > 3 ? '#dc2626' : (obstacle.severity || 1) > 2 ? '#f97316' : '#eab308',
            AlertTriangle,
            obstacle.live_data ? '#fef2f2' : '#ffffff'
          )}
        >
          <Popup>
            <div className="font-sans min-w-[180px]">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-bold text-slate-900 text-sm capitalize">{obstacle.type?.replace('_', ' ') || 'Unknown'}</h3>
                {obstacle.live_data && (
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-[8px] text-red-600 font-bold uppercase">Live</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-600 mb-3 bg-slate-50 p-2 rounded-lg border border-slate-100">
                {obstacle.description || 'No description available'}
              </p>
              <div className="space-y-1 text-[9px] text-slate-500">
                <div className="flex items-center gap-1">
                  <Navigation size={10} />
                  <span>{obstacle.address || 'Unknown location'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase">Severity</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map(level => (
                      <div 
                        key={level}
                        className={`w-1.5 h-1.5 rounded-full ${
                          level <= (obstacle.severity || 1) ? 
                          ((obstacle.severity || 1) > 3 ? 'bg-red-500' : (obstacle.severity || 1) > 2 ? 'bg-orange-500' : 'bg-yellow-500') : 
                          'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase">Source</span>
                  <span className="capitalize">{obstacle.source?.replace('_', ' ') || 'Unknown'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase">Reported</span>
                  <span>{obstacle.created_at ? new Date(obstacle.created_at).toLocaleTimeString() : 'Unknown time'}</span>
                </div>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Incidents */}
      {incidents.map((incident) => incident.location && (
        <Marker 
          key={incident.id || Math.random()} 
          position={[incident.location.lat, incident.location.lng]} 
          icon={incident.isVerified ? redIcon : yellowIcon}
        >
          <Popup>
            <div className="font-sans min-w-[160px]">
              <h3 className="font-bold text-slate-900 text-sm capitalize">{incident.type} Hazard</h3>
              <p className="text-xs text-slate-600 mb-3 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                "{incident.description || 'Verified road safety concern.'}"
              </p>
              <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-100 pt-2">
                <div className="flex items-center gap-1.5">
                  <Shield size={10} className={incident.isVerified ? 'text-blue-600' : 'text-slate-300'} /> 
                  {incident.isVerified ? 'Agent Verified' : 'Community Reported'}
                </div>
                {isAgentView && onDeleteIncident && (
                  <button 
                    onClick={() => incident.id && onDeleteIncident(incident.id)}
                    className="text-red-500 hover:text-red-700 transition-colors p-1"
                  >
                    <X size={12} strokeWidth={3} />
                  </button>
                )}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

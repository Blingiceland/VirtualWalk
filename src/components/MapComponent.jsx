import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Custom walker icon (Amber "Hero" Glow)
const WalkerIcon = L.divIcon({
    className: 'custom-walker-icon',
    html: '<div style="background-color: #f59e0b; width: 24px; height: 24px; border-radius: 50%; border: 3px solid #1e293b; box-shadow: 0 0 0 2px #f59e0b, 0 0 15px rgba(245,158,11,0.5);"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
});

// Component to handle auto-zooming
function MapUpdater({ center }) {
    const map = useMap();
    map.setView(center, map.getZoom());
    return null;
}

export default function MapComponent({ routeData, reachedMilestones, currentMilestone, showFog = true, friends = [] }) {
    const visibleMilestones = reachedMilestones.filter(m => m.lat && m.lng);

    const allPositions = routeData
        .filter(m => m.lat && m.lng)
        .map(m => [m.lat, m.lng]);

    const reachedPositions = visibleMilestones.map(m => [m.lat, m.lng]);

    const center = currentMilestone && currentMilestone.lat
        ? [currentMilestone.lat, currentMilestone.lng]
        : [64.9631, -19.0208];

    // Computed path options based on Fog
    const futurePathOptions = showFog
        ? { color: '#475569', weight: 2, opacity: 0.3, dashArray: '5, 10' }
        : { color: '#64748b', weight: 3, opacity: 0.6 }; // More visible if fog off

    return (
        // Update container to match Nordic Dark Theme (Slate-900 border / dark background)
        <div className="h-64 w-full rounded-xl overflow-hidden shadow-inner border border-slate-700/50 z-0 relative bg-slate-900">
            <MapContainer
                center={center}
                zoom={6}
                scrollWheelZoom={false}
                style={{ height: '100%', width: '100%', background: '#0f172a' }} // Slate-900 background matches
                attributionControl={false}
            >
                {/* Dark Matter / Dark Mode Tiles 
            CartoDB Dark Matter is perfect for this. */}
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    opacity={0.9}
                />

                {/* Future Path (varies by Fog) */}
                <Polyline
                    positions={allPositions}
                    pathOptions={futurePathOptions}
                />

                {/* Strong Past Path (Amber Glow) */}
                <Polyline
                    positions={reachedPositions}
                    pathOptions={{ color: '#f59e0b', weight: 4, opacity: 0.8 }}
                />

                {/* Milestone Markers - Show ALL when fog is OFF, hide when fog is ON */}
                {!showFog && routeData.filter(m => m.lat && m.lng).map(m => {
                    const isReached = reachedMilestones.some(rm => rm.id === m.id);
                    return (
                        <CircleMarker
                            key={m.id}
                            center={[m.lat, m.lng]}
                            pathOptions={{
                                color: isReached ? '#f59e0b' : '#64748b',
                                fillColor: isReached ? '#1e293b' : '#334155',
                                fillOpacity: 1,
                                weight: 2
                            }}
                            radius={4}
                        >
                            <Popup closeButton={false} autoClose={true} closeOnClick={true}>
                                <div className="text-center text-slate-800">
                                    <span className="font-bold text-sm">{m.name}</span>
                                    <br />
                                    <span className="text-xs text-slate-600">{m.cumulativeDistance} km</span>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}

                {currentMilestone && currentMilestone.lat && (
                    <Marker position={[currentMilestone.lat, currentMilestone.lng]} icon={WalkerIcon} zIndexOffset={1000}>
                        <Popup offset={[0, -20]} closeButton={false}>
                            <div className="font-bold text-center">You</div>
                        </Popup>
                    </Marker>
                )}

                {/* Friends Markers */}
                {friends && friends.map(friend => {
                    // We need to estimate friend position based on their totalDistance
                    // Simple heuristic: find the last reached milestone
                    let fMilestone = null;
                    for (let i = 0; i < routeData.length; i++) {
                        if (friend.totalDistance >= routeData[i].cumulativeDistance) {
                            fMilestone = routeData[i];
                        } else {
                            break;
                        }
                    }

                    if (!fMilestone || !fMilestone.lat) return null;

                    return (
                        <Marker
                            key={friend.uid}
                            position={[fMilestone.lat, fMilestone.lng]}
                            icon={L.divIcon({
                                className: 'friend-icon',
                                html: `<div style="background-color: #3b82f6; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(59,130,246,0.5); display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; color: white;">${(friend.displayName || '?').charAt(0)}</div>`,
                                iconSize: [20, 20],
                                iconAnchor: [10, 10]
                            })}
                            zIndexOffset={900}
                        >
                            <Popup offset={[0, -15]} closeButton={false}>
                                <div className="text-center">
                                    <span className="font-bold text-slate-800 block text-xs">{friend.displayName}</span>
                                    <span className="text-[10px] text-slate-500">{Math.floor(friend.totalDistance)} km</span>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}

                <MapUpdater center={center} />
            </MapContainer>
        </div>
    );
}

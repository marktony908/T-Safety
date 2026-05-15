import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Navigation, Map as MapIcon, TrafficCone } from 'lucide-react';

const MapWidget = ({ lat, lon, zoom = 12 }) => {
    const mapContainer = useRef(null);
    const map = useRef(null);
    const marker = useRef(null);
    const [mapLoaded, setMapLoaded] = useState(false);

    const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

    useEffect(() => {
        if (map.current) return; // Initialize map only once

        if (!accessToken) {
            console.error('Mapbox access token is missing');
            return;
        }

        mapboxgl.accessToken = accessToken;

        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: 'mapbox://styles/mapbox/dark-v11',
            center: [lon, lat],
            zoom: zoom,
            attributionControl: false
        });

        map.current.on('load', () => {
            setMapLoaded(true);

            // Add traffic layer via proxy if needed, but Mapbox GL JS 
            // usually requires direct access for vector tiles.
            // We will focus on proxying the Weather API.
            map.current.addSource('mapbox-traffic', {
                type: 'vector',
                url: 'mapbox://mapbox.mapbox-traffic-v1'
            });

            map.current.addLayer({
                'id': 'traffic',
                'type': 'line',
                'source': 'mapbox-traffic',
                'source-layer': 'traffic',
                'paint': {
                    'line-width': 2,
                    'line-color': [
                        'interpolate',
                        ['linear'],
                        ['get', 'congestion'],
                        0, 'rgba(0, 255, 0, 0.5)',
                        0.5, 'rgba(255, 255, 0, 0.5)',
                        1, 'rgba(255, 0, 0, 0.5)'
                    ]
                }
            });

            // Add navigation control
            map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
        });

        marker.current = new mapboxgl.Marker({ color: '#10b981' })
            .setLngLat([lon, lat])
            .addTo(map.current);

        return () => {
            if (map.current) {
                map.current.remove();
                map.current = null;
            }
        };
    }, [accessToken]);

    useEffect(() => {
        if (!map.current || !mapLoaded) return;

        map.current.flyTo({
            center: [lon, lat],
            essential: true
        });

        if (marker.current) {
            marker.current.setLngLat([lon, lat]);
        }
    }, [lat, lon, mapLoaded]);

    if (!accessToken) {
        return (
            <div className="bg-slate-800/30 backdrop-blur-lg p-6 rounded-2xl border border-red-500/30 text-red-400">
                <div className="flex items-center mb-2">
                    <MapIcon className="h-5 w-5 mr-2" />
                    <span className="font-semibold">Map Error</span>
                </div>
                <p className="text-sm">VITE_MAPBOX_ACCESS_TOKEN is missing in environment.</p>
            </div>
        );
    }

    return (
        <div className="bg-slate-800/30 backdrop-blur-lg p-1 rounded-3xl border border-slate-700/50 overflow-hidden relative group">
            <div className="absolute top-4 left-4 z-10 flex items-center space-x-2">
                <div className="bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 text-xs text-emerald-400 font-bold flex items-center shadow-lg">
                    <TrafficCone className="h-3 w-3 mr-1.5" />
                    LIVE TRAFFIC
                </div>
            </div>

            <div ref={mapContainer} className="h-64 w-full rounded-2xl overflow-hidden" />

            <div className="absolute bottom-4 left-4 right-4 z-10 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 text-xs text-white flex items-center shadow-lg">
                    <Navigation className="h-3 w-3 mr-1.5 text-cyan-400" />
                    {lat.toFixed(4)}, {lon.toFixed(4)}
                </div>
            </div>
        </div>
    );
};

export default MapWidget;

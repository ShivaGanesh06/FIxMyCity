import React, { useEffect, useRef } from 'react';

function ensureLeafletLoaded() {
	return new Promise((resolve, reject) => {
		if (window.L) { resolve(window.L); return; }
		const cssHref = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
		if (![...document.styleSheets].some(s => s.href && s.href.includes('leaflet'))) {
			const link = document.createElement('link');
			link.rel = 'stylesheet';
			link.href = cssHref;
			document.head.appendChild(link);
		}
		const script = document.createElement('script');
		script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
		script.async = true;
		script.onload = () => resolve(window.L);
		script.onerror = reject;
		document.body.appendChild(script);
	});
}

export default function MapView({ center = [17.385044, 78.486671], zoom = 12, markers = [], height = '60vh' }) {
	const mapRef = useRef(null);
	const mapInstanceRef = useRef(null);
	const layerGroupRef = useRef(null);

	useEffect(() => {
		let mounted = true;
		ensureLeafletLoaded().then((L) => {
			if (!mounted || !mapRef.current) return;
			if (!mapInstanceRef.current) {
				const map = L.map(mapRef.current).setView(center, zoom);
				L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map);
				layerGroupRef.current = L.layerGroup().addTo(map);
				mapInstanceRef.current = map;
			} else {
				mapInstanceRef.current.setView(center, zoom);
			}
			// update markers
			if (layerGroupRef.current) {
				layerGroupRef.current.clearLayers();
				markers.forEach((m) => {
					if (m.lat && m.lng) {
						const opt = {};
						if (m.iconUrl) opt.icon = L.icon({ iconUrl: m.iconUrl, iconSize: [24,24] });
						const mk = L.marker([m.lat, m.lng], opt).addTo(layerGroupRef.current);
						if (m.popupHtml) mk.bindPopup(m.popupHtml);
					}
				});
			}
		});
		return () => { mounted = false; };
	}, [JSON.stringify(markers), center[0], center[1], zoom]);

	return <div ref={mapRef} style={{ width: '100%', height, borderRadius: 12, overflow: 'hidden' }} />;
}

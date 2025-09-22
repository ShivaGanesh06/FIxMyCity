import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

function ensureLeafletLoaded() {
	return new Promise((resolve, reject) => {
		if (window.L) { resolve(window.L); return; }
		// inject CSS if missing
		const cssHref = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
		if (![...document.styleSheets].some(s => s.href && s.href.includes('leaflet'))) {
			const link = document.createElement('link');
			link.rel = 'stylesheet';
			link.href = cssHref;
			document.head.appendChild(link);
		}
		// inject JS
		const script = document.createElement('script');
		script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
		script.async = true;
		script.onload = () => resolve(window.L);
		script.onerror = reject;
		document.body.appendChild(script);
	});
}

export default function ReportMap() {
	const mapRef = useRef(null);
	const mapInstanceRef = useRef(null);
	const [selectedLatLng, setSelectedLatLng] = useState(null);
	const [type, setType] = useState('pothole');
	const [description, setDescription] = useState('');
	const [file, setFile] = useState(null);
	const { addIssue, selectedCity } = useApp();

	useEffect(() => {
		let isMounted = true;
		ensureLeafletLoaded().then((L) => {
			if (!isMounted || !mapRef.current) return;
			if (mapInstanceRef.current) return;
			const map = L.map(mapRef.current).setView([17.385044, 78.486671], 12);
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map);
			map.on('click', function(e) {
				setSelectedLatLng(e.latlng);
				alert(`Location selected: ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`);
			});
			mapInstanceRef.current = map;
		});
		return () => { isMounted = false; };
	}, []);

	const iconsRef = useRef(null);
	useEffect(() => {
		if (!window.L) return;
		iconsRef.current = {
			pothole: window.L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/565/565547.png', iconSize: [32,32] }),
			garbage: window.L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/502/502195.png', iconSize: [32,32] }),
			road: window.L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png', iconSize: [32,32] })
		};
	}, [window.L]);

	const useMyLocation = async () => {
		try {
			const res = await fetch('https://ip-api.com/json/');
			const data = await res.json();
			if (data.status === 'success') {
				const latlng = { lat: data.lat, lng: data.lon };
				setSelectedLatLng(latlng);
				const L = window.L; const map = mapInstanceRef.current;
				if (L && map) {
					map.setView([latlng.lat, latlng.lng], 15);
					L.marker([latlng.lat, latlng.lng]).addTo(map)
						.bindPopup('📍 Approximate Location (IP-based)').openPopup();
				}
			} else {
				alert('Unable to fetch location. Please click on the map.');
			}
		} catch (err) {
			console.error(err);
			alert('Error fetching location. Please click on the map.');
		}
	};

	const submitIssue = () => {
		if (!selectedLatLng) {
			alert('Please select a location (click map or use GPS/IP).');
			return;
		}
		const L = window.L; const map = mapInstanceRef.current;
		let url = '';
		if (file) {
			url = URL.createObjectURL(file);
		}
		if (L && map) {
			const icon = iconsRef.current && iconsRef.current[type];
			const marker = L.marker([selectedLatLng.lat, selectedLatLng.lng], icon ? { icon } : undefined).addTo(map);
			const imgHTML = url ? `<br><img src="${url}" width="150">` : '';
			marker.bindPopup(`<b>${type.toUpperCase()}</b><br>${description}${imgHTML}`).openPopup();
		}
		// Add to app issues as well
		try {
			const locString = `${selectedLatLng.lat.toFixed(5)}, ${selectedLatLng.lng.toFixed(5)}`;
			const mappedType = type === 'road' ? 'Damaged Road' : (type === 'garbage' ? 'Garbage' : 'Pothole');
			addIssue({
				location: locString,
				latitude: selectedLatLng.lat,
				longitude: selectedLatLng.lng,
				type: mappedType,
				description,
				photo: file ? file.name : '',
				photoUrl: url
			});
			alert('Issue reported and added to dashboard.');
			window.location.hash = '/dashboard';
		} catch (e) {
			console.error(e);
		}
		// reset local form state
		setDescription('');
		setFile(null);
		setSelectedLatLng(null);
	};

	return (
		<div className="container" style={{ padding: 0 }}>
			<div className="hero" style={{ paddingBottom: 0 }}>
				<h1>Report an Issue</h1>
				<p>{selectedCity ? `City: ${selectedCity}` : 'Select a city from Home'}</p>
			</div>
			<div className="row" style={{ alignItems: 'flex-start', padding: 16, gap: 16 }}>
				<div className="section" style={{ width: 360 }}>
					<h3>Details</h3>
					<div className="form">
						<div className="field">
							<label className="label">Issue Type</label>
							<select className="select" value={type} onChange={(e) => setType(e.target.value)}>
								<option value="pothole">Pothole</option>
								<option value="garbage">Garbage</option>
								<option value="road">Damaged Road</option>
							</select>
						</div>
						<div className="field">
							<label className="label">Description</label>
							<textarea className="textarea" placeholder="Enter description" value={description} onChange={(e) => setDescription(e.target.value)} />
						</div>
						<div className="field">
							<label className="label">Photo</label>
							<input className="input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
						</div>
						<div className="row">
							<button className="btn" onClick={useMyLocation}>📍 Use My Location</button>
							<button className="btn btn-primary" onClick={submitIssue}>Report Issue</button>
							<a className="btn" href="#/dashboard">Back</a>
						</div>
						<div className="muted" style={{ fontSize: 12 }}>Or click on the map to set location</div>
					</div>
				</div>
				<div className="section grow" style={{ padding: 0 }}>
					<div ref={mapRef} style={{ width: '100%', height: '70vh', borderRadius: 16, overflow: 'hidden' }} />
				</div>
			</div>
		</div>
	);
}

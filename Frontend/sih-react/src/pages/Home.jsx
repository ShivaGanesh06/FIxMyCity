import React from 'react';
import { useApp } from '../context/AppContext.jsx';

function CityCard({ name, image, onSelect }) {
	const click = () => onSelect(name);
	return (
		<div className="card" onClick={click} role="button" tabIndex={0}>
			<div className="card-media" style={{ backgroundImage: `url(${image})` }} />
			<div className="card-body">
				<div className="card-title">{name}</div>
				<span className="chip">Select</span>
			</div>
		</div>
	);
}

export default function Home() {
	const { setSelectedCity } = useApp();
	const cities = [
		{ name: 'Hyderabad', image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958b?q=80&w=1200&auto=format&fit=crop' },
		{ name: 'Bengaluru', image: 'https://images.unsplash.com/photo-1605074325845-3af3d13bb46e?q=80&w=1200&auto=format&fit=crop' },
		{ name: 'Chennai', image: 'https://images.unsplash.com/photo-1596257672152-9380abd8d2fb?q=80&w=1200&auto=format&fit=crop' },
		{ name: 'Mumbai', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?q=80&w=1200&auto=format&fit=crop' }
	];
	const handleSelect = (name) => {
		try { localStorage.setItem('cir_city', JSON.stringify(name)); } catch {}
		setSelectedCity(name);
		window.location.hash = '/login';
	};
	return (
		<div className="container">
			<div className="hero">
				<h1>Select Your City</h1>
				<p>Choose a city to continue to login</p>
			</div>
			<div className="grid">{cities.map((c) => (
				<CityCard key={c.name} {...c} onSelect={handleSelect} />
			))}</div>
		</div>
	);
}

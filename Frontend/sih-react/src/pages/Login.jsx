import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Login() {
	const { selectedCity, role, setRole } = useApp();
	useEffect(() => { if (!selectedCity) window.location.hash = '/'; }, [selectedCity]);
	const onSubmit = (e) => { e.preventDefault(); if (role) window.location.hash = '/dashboard'; };
	return (
		<div className="container">
			<div className="hero">
				<h1>Login</h1>
				<p>{`City: ${selectedCity || '—'}`}</p>
			</div>
			<div className="section" style={{ maxWidth: 520, margin: '0 auto' }}>
				<form className="form" onSubmit={onSubmit}>
					<div className="field">
						<label className="label">Select role</label>
						<select className="select" value={role || ''} onChange={(e) => setRole(e.target.value)}>
							<option value="" disabled>Choose...</option>
							<option value="Citizen">Citizen</option>
							<option value="Municipality Staff">Municipality Staff</option>
							<option value="Contractor">Contractor</option>
						</select>
					</div>
					<button className="btn btn-primary">Continue</button>
				</form>
			</div>
		</div>
	);
}

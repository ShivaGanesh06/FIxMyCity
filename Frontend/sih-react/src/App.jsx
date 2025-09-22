import React, { useCallback, useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Citizen from './pages/Citizen.jsx';
import Municipality from './pages/Municipality.jsx';
import ReportMap from './pages/ReportMap.jsx';

function useHashLocation() {
	const [hash, setHash] = useState(() => window.location.hash.replace('#', '') || '/');
	useEffect(() => {
		const onHashChange = () => setHash(window.location.hash.replace('#', '') || '/');
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	}, []);
	const navigate = useCallback((path) => { window.location.hash = path; }, []);
	return [hash, navigate];
}

function Navbar() {
	const { selectedCity, role, setRole, setSelectedCity } = useApp();
	const logout = () => { setRole(''); setSelectedCity(''); window.location.hash = '/'; };
	return (
		<div className="navbar">
			<div className="nav-inner container">
				<div className="brand">
					<div className="brand-logo" />
					<div>Civic Issue Reporter</div>
				</div>
				<div className="nav-actions">
					{selectedCity ? <span className="badge">{`City: ${selectedCity}`}</span> : null}
					{role ? <span className="badge">{`Role: ${role}`}</span> : null}
					{(role || selectedCity) ? <button className="btn btn-outline" onClick={logout}>Reset</button> : null}
				</div>
			</div>
		</div>
	);
}

function Dashboard() {
	const { selectedCity, role, issues } = useApp();
	const [search, setSearch] = useState('');
	useEffect(() => {
		if (!selectedCity) window.location.hash = '/';
		else if (!role) window.location.hash = '/login';
	}, [selectedCity, role]);
	const filtered = React.useMemo(() => {
		const lower = search.toLowerCase();
		return issues.filter((it) =>
			it.city === selectedCity && (
				it.id.toLowerCase().includes(lower) ||
				(it.type || '').toLowerCase().includes(lower) ||
				(it.description || '').toLowerCase().includes(lower)
			)
		);
	}, [issues, selectedCity, search]);
	return (
		<div className="container">
			<div className="hero">
				<h1>Issue Dashboard</h1>
				<p>{`${role} • ${selectedCity}`}</p>
			</div>
			{role === 'Citizen' && <Citizen allIssues={filtered} search={search} setSearch={setSearch} />}
			{role === 'Municipality Staff' && <Municipality allIssues={filtered} search={search} setSearch={setSearch} />}
		</div>
	);
}

function Router() {
	const [hash] = useHashLocation();
	return (
		<>
			<Navbar />
			{hash === '/' && <Home />}
			{hash === '/login' && <Login />}
			{hash === '/dashboard' && <Dashboard />}
			{hash === '/report' && <ReportMap />}
		</>
	);
}

export default function App() {
	return (
		<AppProvider>
			<Router />
		</AppProvider>
	);
}

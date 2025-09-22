import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import MapView from '../components/MapView.jsx';

export default function Citizen({ allIssues, search, setSearch }) {
	const { userId, upvoteIssue, citizenProfile, setCitizenProfile, upsertCitizen, selectedCity } = useApp();
	const myIssues = (allIssues || []).filter((it) => it.reporterId === userId);
	const othersIssues = (allIssues || []).filter((it) => it.reporterId !== userId);
	const [name, setName] = useState(citizenProfile.name || '');
	useEffect(() => {
		const prof = { ...citizenProfile, userId, name };
		setCitizenProfile(prof);
		upsertCitizen(prof);
	}, [name]);

	const markers = useMemo(() => {
		return othersIssues
			.filter((it) => typeof it.latitude === 'number' && typeof it.longitude === 'number')
			.map((it) => ({
				lat: it.latitude,
				lng: it.longitude,
				popupHtml: `<b>${it.type || 'Issue'}</b><br>${it.location || ''}${it.description ? `<br>${it.description}` : ''}`,
				iconUrl: it.type === 'Pothole' ? 'https://cdn-icons-png.flaticon.com/512/565/565547.png' : (it.type === 'Garbage' ? 'https://cdn-icons-png.flaticon.com/512/502/502195.png' : undefined)
			}));
	}, [othersIssues]);

	return (
		<div className="page">
			<div className="toolbar">
				<input className="input search" placeholder="Search by ID, type or keyword" value={search} onChange={(e) => setSearch(e.target.value)} />
				<a href="#/report" className="btn btn-primary">Report New Issue</a>
			</div>
			<div className="spacer" />
			<div className="section">
				<h3>Your Details</h3>
				<div className="form">
					<div className="field">
						<label className="label">Your name</label>
						<input className="input" placeholder="e.g., Ananya Sharma" value={name} onChange={(e) => setName(e.target.value)} />
					</div>
				</div>
			</div>
			<div className="spacer" />
			<div className="section">
				<h3>Your Reports</h3>
				<div className="issue-grid">
					{myIssues.length === 0 ? <div className="placeholder">No issues yet</div> :
						myIssues.map((it) => (
							<div key={it.id} className="issue-card">
								<div className="row">
									<a href={`#/issue/${it.id}`}><strong>{it.id}</strong></a>
									<span className={`status ${it.status.toLowerCase().replace(' ', '')}`}>{it.status}</span>
									<span className="right muted">{new Date(it.createdAt).toLocaleString()}</span>
								</div>
								{it.photoUrl ? <img src={it.photoUrl} alt={it.id} style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} /> : null}
								<div className="muted">{`${it.type} • ${it.location}`}</div>
								{it.description ? <div>{it.description}</div> : null}
								<div className="row">
									<button className="btn" onClick={() => upvoteIssue(it.id)}>{`Upvote (${it.upvotes || 0})`}</button>
								</div>
							</div>
						))}
				</div>
			</div>
			<div className="spacer" />
			<div className="section">
				<h3>City Issues - Map</h3>
				{markers.length === 0 ? <div className="placeholder">No landmarks yet. Report issues to populate the map.</div> : <MapView markers={markers} height="50vh" />}
			</div>
			<div className="spacer" />
			<div className="section">
				<h3>City Issues - List</h3>
				<div className="issue-grid">
					{othersIssues.length === 0 ? <div className="placeholder">No issues found</div> : othersIssues.map((it) => (
						<div key={it.id} className="issue-card">
							<div className="row">
								<a href={`#/issue/${it.id}`}><strong>{it.id}</strong></a>
								<span className={`status ${it.status.toLowerCase().replace(' ', '')}`}>{it.status}</span>
								<span className="right muted">{it.location}</span>
							</div>
							{it.description ? <div>{it.description}</div> : null}
						</div>
					))}
				</div>
			</div>
		</div>
	);
}

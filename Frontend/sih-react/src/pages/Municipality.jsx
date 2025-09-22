import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Municipality({ allIssues, search, setSearch }) {
	const { updateIssue, assigneeOptions, contractors } = useApp();
	const stats = useMemo(() => ({
		total: (allIssues || []).length,
		pending: (allIssues || []).filter((i) => i.status === 'Pending').length,
		inprogress: (allIssues || []).filter((i) => i.status === 'In Progress').length,
		resolved: (allIssues || []).filter((i) => i.status === 'Resolved').length,
	}), [allIssues]);
	const [filters, setFilters] = useState({ type: '', status: '' });
	const filtered = (allIssues || []).filter((it) =>
		(!filters.type || it.type === filters.type) && (!filters.status || it.status === filters.status)
	);
	return (
		<div className="page">
			<div className="toolbar">
				<input className="input search" placeholder="Search by ID, type or keyword" value={search} onChange={(e) => setSearch(e.target.value)} />
				<div className="row">
					<select className="select" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
						<option value="">All Types</option>
						<option value="Pothole">Pothole</option>
						<option value="Streetlight">Streetlight</option>
						<option value="Garbage">Garbage</option>
						<option value="Water Leakage">Water Leakage</option>
						<option value="Other">Other</option>
					</select>
					<select className="select" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
						<option value="">All Status</option>
						<option value="Pending">Pending</option>
						<option value="In Progress">In Progress</option>
						<option value="Resolved">Resolved</option>
					</select>
				</div>
			</div>
			<div className="spacer" />
			<div className="stats">
				<div className="stat">
					<div className="value">{stats.total}</div>
					<div className="label">Total Issues</div>
				</div>
				<div className="stat pending">
					<div className="value">{stats.pending}</div>
					<div className="label">Pending</div>
				</div>
				<div className="stat inprogress">
					<div className="value">{stats.inprogress}</div>
					<div className="label">In Progress</div>
				</div>
				<div className="stat resolved">
					<div className="value">{stats.resolved}</div>
					<div className="label">Resolved</div>
				</div>
			</div>
			<div className="spacer" />
			<div className="section">
				<div className="row" style={{ marginBottom: 10 }}>
					<strong>All Issues</strong>
				</div>
				<table className="table">
					<thead>
						<tr>
							<th>Photo</th>
							<th>ID</th>
							<th>Type</th>
							<th>Location</th>
							<th>Status</th>
							<th>Upvotes</th>
							<th>Interested</th>
							<th>Assignee / Actions</th>
						</tr>
					</thead>
					<tbody>
						{filtered.map((it) => (
							<tr key={it.id}>
								<td>{it.photoUrl ? <img src={it.photoUrl} alt={it.id} style={{ width: 56, height: 40, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }} /> : null}</td>
								<td><a href={`#/issue/${it.id}`}>{it.id}</a></td>
								<td>{it.type}</td>
								<td>{it.location}</td>
								<td><span className={`status ${it.status.toLowerCase().replace(' ', '')}`}>{it.status}</span></td>
								<td>{it.upvotes || 0}</td>
								<td>{(it.interestedContractors || []).length}</td>
								<td>
									<div className="row">
										<select className="select" value={it.assignedTo || ''} onChange={(e) => updateIssue(it.id, { assignedTo: e.target.value })}>
											<option value="">Select Assignee</option>
											{assigneeOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
											{contractors.map((c) => <option key={`Contractor:${c.contractorId}`} value={`Contractor:${c.contractorId}`}>{`${c.name || c.contractorId} (${c.specialization || 'General'})`}</option>)}
										</select>
										<select className="select" value={it.status} onChange={(e) => updateIssue(it.id, { status: e.target.value })}>
											<option value="Pending">Pending</option>
											<option value="In Progress">In Progress</option>
											<option value="Resolved">Resolved</option>
										</select>
										{(() => {
											const selected = it.assignedTo && it.assignedTo.startsWith('Contractor:') ? it.assignedTo.replace('Contractor:', '') : (it.interestedContractors || [])[0];
											return selected ? <a className="btn" href={`#/contractor/${selected}?issueId=${it.id}`}>View Contractor</a> : null;
										})()}
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

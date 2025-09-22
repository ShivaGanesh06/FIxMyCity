import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const storage = {
	get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
	set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
	remove(key) { localStorage.removeItem(key); }
};

const AppContext = createContext(null);

export function AppProvider({ children }) {
	const [selectedCity, setSelectedCity] = useState(() => storage.get('cir_city', ''));
	const [role, setRole] = useState(() => storage.get('cir_role', ''));
	const [issues, setIssues] = useState(() => storage.get('cir_issues', []));
	const [userId] = useState(() => storage.get('cir_user', () => `u_${Math.random().toString(36).slice(2, 8)}`) || `u_${Math.random().toString(36).slice(2, 8)}`);
	const [contractorProfile, setContractorProfile] = useState(() => storage.get('cir_contractor_profile', { contractorId: userId, name: '', location: '', specialization: '' }));
	const [contractors, setContractors] = useState(() => storage.get('cir_contractors', []));
	const [citizenProfile, setCitizenProfile] = useState(() => storage.get('cir_citizen_profile', { userId, name: '' }));
	const [citizens, setCitizens] = useState(() => storage.get('cir_citizens', []));

	useEffect(() => storage.set('cir_city', selectedCity), [selectedCity]);
	useEffect(() => storage.set('cir_role', role), [role]);
	useEffect(() => storage.set('cir_issues', issues), [issues]);
	useEffect(() => storage.set('cir_user', userId), [userId]);
	useEffect(() => storage.set('cir_contractor_profile', contractorProfile), [contractorProfile]);
	useEffect(() => storage.set('cir_contractors', contractors), [contractors]);
	useEffect(() => storage.set('cir_citizen_profile', citizenProfile), [citizenProfile]);
	useEffect(() => storage.set('cir_citizens', citizens), [citizens]);

	const addIssue = useCallback((payload) => {
		const id = `ISS-${Date.now().toString().slice(-6)}`;
		const now = new Date().toISOString();
		setIssues((prev) => [{
			id,
			city: selectedCity,
			reporterId: userId,
			reporterName: (payload && payload.reporterName) || (citizenProfile && citizenProfile.name) || '',
			status: 'Pending',
			upvotes: 0,
			assignedTo: '',
			interestedContractors: [],
			createdAt: now,
			updatedAt: now,
			...payload
		}, ...prev]);
		return id;
	}, [selectedCity, userId, citizenProfile]);

	const upvoteIssue = useCallback((id) => {
		setIssues((prev) => prev.map((it) => it.id === id ? { ...it, upvotes: (it.upvotes || 0) + 1 } : it));
	}, []);

	const updateIssue = useCallback((id, changes) => {
		setIssues((prev) => prev.map((it) => it.id === id ? { ...it, ...changes, updatedAt: new Date().toISOString() } : it));
	}, []);

	const expressInterest = useCallback((issueId, contractorId) => {
		setIssues((prev) => prev.map((it) => it.id === issueId ? { ...it, interestedContractors: Array.from(new Set([...(it.interestedContractors || []), contractorId])) } : it));
	}, []);

	const withdrawInterest = useCallback((issueId, contractorId) => {
		setIssues((prev) => prev.map((it) => it.id === issueId ? { ...it, interestedContractors: (it.interestedContractors || []).filter((c) => c !== contractorId) } : it));
	}, []);

	const upsertContractor = useCallback((profile) => {
		setContractors((prev) => {
			const idx = prev.findIndex((c) => c.contractorId === profile.contractorId);
			if (idx === -1) return [{ ...profile }, ...prev];
			const updated = [...prev];
			updated[idx] = { ...updated[idx], ...profile };
			return updated;
		});
	}, []);

	const upsertCitizen = useCallback((profile) => {
		setCitizens((prev) => {
			const idx = prev.findIndex((c) => c.userId === profile.userId);
			if (idx === -1) return [{ ...profile }, ...prev];
			const updated = [...prev];
			updated[idx] = { ...updated[idx], ...profile };
			return updated;
		});
	}, []);

	const assigneeOptions = useMemo(() => (
		[
			'Team A', 'Team B', 'Road Works Crew', 'Electrical Squad', 'Waste Mgmt Unit'
		]
	), []);

	const value = useMemo(() => ({ selectedCity, setSelectedCity, role, setRole, issues, addIssue, upvoteIssue, updateIssue, userId, contractorProfile, setContractorProfile, contractors, upsertContractor, expressInterest, withdrawInterest, assigneeOptions, citizenProfile, setCitizenProfile, citizens, upsertCitizen }), [selectedCity, role, issues, addIssue, upvoteIssue, updateIssue, userId, contractorProfile, contractors, upsertContractor, expressInterest, withdrawInterest, assigneeOptions, citizenProfile, citizens, upsertCitizen]);
	return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
	return useContext(AppContext);
}

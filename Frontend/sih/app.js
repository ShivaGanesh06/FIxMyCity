/* global React, ReactDOM */
const { useState, useEffect, useMemo, useCallback, createContext, useContext } = React;

// Simple hash-router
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

// Storage utils
const storage = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
  remove(key) { localStorage.removeItem(key); }
};

// Context
const AppContext = createContext(null);
function AppProvider({ children }) {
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
  return React.createElement(AppContext.Provider, { value }, children);
}
function useApp() { return useContext(AppContext); }

// Components
function Navbar() {
  const { selectedCity, role, setRole, setSelectedCity } = useApp();
  const logout = () => { setRole(''); setSelectedCity(''); window.location.hash = '/'; };
  return (
    React.createElement('div', { className: 'navbar' },
      React.createElement('div', { className: 'nav-inner container' },
        React.createElement('div', { className: 'brand' },
          React.createElement('div', { className: 'brand-logo' }),
          React.createElement('div', null, 'Civic Issue Reporter')
        ),
        React.createElement('div', { className: 'nav-actions' },
          selectedCity ? React.createElement('span', { className: 'badge' }, `City: ${selectedCity}`) : null,
          role ? React.createElement('span', { className: 'badge' }, `Role: ${role}`) : null,
          role || selectedCity ? React.createElement('button', { className: 'btn btn-outline', onClick: logout }, 'Reset') : null
        )
      )
    )
  );
}

function CityCard({ name, image }) {
  const { setSelectedCity } = useApp();
  const click = () => { setSelectedCity(name); window.location.hash = '/login'; };
  return (
    React.createElement('div', { className: 'card', onClick: click, role: 'button', tabIndex: 0 },
      React.createElement('div', { className: 'card-media', style: { backgroundImage: `url(${image})` } }),
      React.createElement('div', { className: 'card-body' },
        React.createElement('div', { className: 'card-title' }, name),
        React.createElement('span', { className: 'chip' }, 'Select')
      )
    )
  );
}

function LandingPage() {
  const cities = [
    { name: 'Hyderabad', image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958b?q=80&w=1200&auto=format&fit=crop' },
    { name: 'Bengaluru', image: 'https://images.unsplash.com/photo-1605074325845-3af3d13bb46e?q=80&w=1200&auto=format&fit=crop' },
    { name: 'Chennai', image: 'https://images.unsplash.com/photo-1596257672152-9380abd8d2fb?q=80&w=1200&auto=format&fit=crop' },
    { name: 'Mumbai', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?q=80&w=1200&auto=format&fit=crop' }
  ];
  return (
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, 'Select Your City'),
        React.createElement('p', null, 'Choose a city to continue to login')
      ),
      React.createElement('div', { className: 'grid' }, cities.map((c) => React.createElement(CityCard, { key: c.name, ...c })))
    )
  );
}

function LoginPage() {
  const { selectedCity, role, setRole } = useApp();
  useEffect(() => { if (!selectedCity) window.location.hash = '/'; }, [selectedCity]);
  const onSubmit = (e) => { e.preventDefault(); if (role) window.location.hash = '/dashboard'; };
  return (
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, 'Login'),
        React.createElement('p', null, `City: ${selectedCity || '—'}`)
      ),
      React.createElement('div', { className: 'section', style: { maxWidth: 520, margin: '0 auto' } },
        React.createElement('form', { className: 'form', onSubmit },
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Select role'),
            React.createElement('select', { className: 'select', value: role || '', onChange: (e) => setRole(e.target.value) },
              React.createElement('option', { value: '', disabled: true }, 'Choose...'),
              React.createElement('option', { value: 'Citizen' }, 'Citizen'),
              React.createElement('option', { value: 'Municipality Staff' }, 'Municipality Staff'),
              React.createElement('option', { value: 'Contractor' }, 'Contractor')
            )
          ),
          React.createElement('button', { className: 'btn btn-primary' }, 'Continue')
        )
      )
    )
  );
}

function ReportIssuePage() {
  const { selectedCity, addIssue } = useApp();
  const [form, setForm] = useState({ photo: '', photoUrl: '', location: '', type: '', description: '' });
  useEffect(() => { if (!selectedCity) window.location.hash = '/'; }, [selectedCity]);
  const onSubmit = (e) => {
    e.preventDefault();
    const id = addIssue(form);
    alert(`Issue submitted with ID ${id}`);
    window.location.hash = '/dashboard';
  };
  return (
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, 'Report an Issue'),
        React.createElement('p', null, 'Provide details to help us resolve it quickly')
      ),
      React.createElement('div', { className: 'section' },
        React.createElement('form', { className: 'form', onSubmit },
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Upload photo (mock input)'),
            React.createElement('input', { className: 'input', type: 'file', accept: 'image/*', onChange: (e) => {
              const file = e.target.files && e.target.files[0];
              if (file) {
                const url = URL.createObjectURL(file);
                setForm((f) => ({ ...f, photo: file.name, photoUrl: url }));
              }
            } })
          ),
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Location (auto/manual)'),
            React.createElement('input', { className: 'input', placeholder: 'e.g., Near MG Road metro station', value: form.location, onChange: (e) => setForm((f) => ({ ...f, location: e.target.value })) })
          ),
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Issue type'),
            React.createElement('select', { className: 'select', value: form.type, onChange: (e) => setForm((f) => ({ ...f, type: e.target.value })) },
              React.createElement('option', { value: '', disabled: true }, 'Choose...'),
              React.createElement('option', { value: 'Pothole' }, 'Pothole'),
              React.createElement('option', { value: 'Streetlight' }, 'Streetlight'),
              React.createElement('option', { value: 'Garbage' }, 'Garbage'),
              React.createElement('option', { value: 'Water Leakage' }, 'Water Leakage'),
              React.createElement('option', { value: 'Other' }, 'Other')
            )
          ),
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Short description'),
            React.createElement('textarea', { className: 'textarea', placeholder: 'Describe the issue...', value: form.description, onChange: (e) => setForm((f) => ({ ...f, description: e.target.value })) })
          ),
          React.createElement('div', { className: 'row' },
            React.createElement('button', { className: 'btn btn-primary' }, 'Submit Issue'),
            React.createElement('a', { className: 'btn', href: '#/dashboard' }, 'Back to Dashboard')
          )
        )
      )
    )
  );
}

function CitizenDashboard({ allIssues, search, setSearch }) {
  const { userId, upvoteIssue, citizenProfile, setCitizenProfile, upsertCitizen } = useApp();
  const myIssues = allIssues.filter((it) => it.reporterId === userId);
  const [name, setName] = useState(citizenProfile.name || '');
  useEffect(() => {
    const prof = { ...citizenProfile, userId, name };
    setCitizenProfile(prof);
    upsertCitizen(prof);
  }, [name]);
  return (
    React.createElement('div', { className: 'page' },
      React.createElement('div', { className: 'toolbar' },
        React.createElement('input', { className: 'input search', placeholder: 'Search by ID, type or keyword', value: search, onChange: (e) => setSearch(e.target.value) }),
        React.createElement('a', { href: '#/report', className: 'btn btn-primary' }, 'Report New Issue')
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('h3', null, 'Your Details'),
        React.createElement('div', { className: 'form' },
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Your name'),
            React.createElement('input', { className: 'input', placeholder: 'e.g., Ananya Sharma', value: name, onChange: (e) => setName(e.target.value) })
          )
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('h3', null, 'Your Reports'),
        React.createElement('div', { className: 'issue-grid' },
          myIssues.length === 0 ? React.createElement('div', { className: 'placeholder' }, 'No issues yet') :
            myIssues.map((it) => (
              React.createElement('div', { key: it.id, className: 'issue-card' },
                React.createElement('div', { className: 'row' },
                  React.createElement('a', { href: `#/issue/${it.id}` }, React.createElement('strong', null, it.id)),
                  React.createElement('span', { className: `status ${it.status.toLowerCase().replace(' ', '')}` }, it.status),
                  React.createElement('span', { className: 'right muted' }, new Date(it.createdAt).toLocaleString())
                ),
                it.photoUrl ? React.createElement('img', { src: it.photoUrl, alt: it.id, style: { width: '100%', borderRadius: 8, border: '1px solid var(--border)' } }) : null,
                React.createElement('div', { className: 'muted' }, `${it.type} • ${it.location}`),
                it.description ? React.createElement('div', null, it.description) : null,
                React.createElement('div', { className: 'row' },
                  React.createElement('button', { className: 'btn', onClick: () => upvoteIssue(it.id) }, `Upvote (${it.upvotes || 0})`)
                )
              )
            ))
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('h3', null, 'City Issues (Map/List placeholder)'),
        React.createElement('div', { className: 'placeholder' }, 'Map or list view will appear here')
      )
    )
  );
}

function MunicipalityDashboard({ allIssues, search, setSearch }) {
  const { updateIssue, issues, assigneeOptions, contractors } = useApp();
  const stats = useMemo(() => ({
    total: allIssues.length,
    pending: allIssues.filter((i) => i.status === 'Pending').length,
    inprogress: allIssues.filter((i) => i.status === 'In Progress').length,
    resolved: allIssues.filter((i) => i.status === 'Resolved').length,
  }), [allIssues]);
  const [filters, setFilters] = useState({ type: '', status: '' });
  const filtered = allIssues.filter((it) =>
    (!filters.type || it.type === filters.type) && (!filters.status || it.status === filters.status)
  );
  return (
    React.createElement('div', { className: 'page' },
      React.createElement('div', { className: 'toolbar' },
        React.createElement('input', { className: 'input search', placeholder: 'Search by ID, type or keyword', value: search, onChange: (e) => setSearch(e.target.value) }),
        React.createElement('div', { className: 'row' },
          React.createElement('select', { className: 'select', value: filters.type, onChange: (e) => setFilters((f) => ({ ...f, type: e.target.value })) },
            React.createElement('option', { value: '' }, 'All Types'),
            React.createElement('option', { value: 'Pothole' }, 'Pothole'),
            React.createElement('option', { value: 'Streetlight' }, 'Streetlight'),
            React.createElement('option', { value: 'Garbage' }, 'Garbage'),
            React.createElement('option', { value: 'Water Leakage' }, 'Water Leakage'),
            React.createElement('option', { value: 'Other' }, 'Other')
          ),
          React.createElement('select', { className: 'select', value: filters.status, onChange: (e) => setFilters((f) => ({ ...f, status: e.target.value })) },
            React.createElement('option', { value: '' }, 'All Status'),
            React.createElement('option', { value: 'Pending' }, 'Pending'),
            React.createElement('option', { value: 'In Progress' }, 'In Progress'),
            React.createElement('option', { value: 'Resolved' }, 'Resolved')
          )
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'stats' },
        React.createElement('div', { className: 'stat' },
          React.createElement('div', { className: 'value' }, stats.total),
          React.createElement('div', { className: 'label' }, 'Total Issues')
        ),
        React.createElement('div', { className: 'stat pending' },
          React.createElement('div', { className: 'value' }, stats.pending),
          React.createElement('div', { className: 'label' }, 'Pending')
        ),
        React.createElement('div', { className: 'stat inprogress' },
          React.createElement('div', { className: 'value' }, stats.inprogress),
          React.createElement('div', { className: 'label' }, 'In Progress')
        ),
        React.createElement('div', { className: 'stat resolved' },
          React.createElement('div', { className: 'value' }, stats.resolved),
          React.createElement('div', { className: 'label' }, 'Resolved')
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('div', { className: 'row', style: { marginBottom: 10 } },
          React.createElement('strong', null, 'All Issues')
        ),
        React.createElement('table', { className: 'table' },
          React.createElement('thead', null,
            React.createElement('tr', null,
              React.createElement('th', null, 'Photo'),
              React.createElement('th', null, 'ID'),
              React.createElement('th', null, 'Type'),
              React.createElement('th', null, 'Location'),
              React.createElement('th', null, 'Status'),
              React.createElement('th', null, 'Upvotes'),
              React.createElement('th', null, 'Interested'),
              React.createElement('th', null, 'Assignee / Actions')
            )
          ),
          React.createElement('tbody', null,
            filtered.map((it) => (
              React.createElement('tr', { key: it.id },
                React.createElement('td', null, it.photoUrl ? React.createElement('img', { src: it.photoUrl, alt: it.id, style: { width: 56, height: 40, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' } }) : null),
                React.createElement('td', null, React.createElement('a', { href: `#/issue/${it.id}` }, it.id)),
                React.createElement('td', null, it.type),
                React.createElement('td', null, it.location),
                React.createElement('td', null, React.createElement('span', { className: `status ${it.status.toLowerCase().replace(' ', '')}` }, it.status)),
                React.createElement('td', null, it.upvotes || 0),
                React.createElement('td', null, (it.interestedContractors || []).length),
                React.createElement('td', null,
                  React.createElement('div', { className: 'row' },
                    React.createElement('select', { className: 'select', value: it.assignedTo || '', onChange: (e) => updateIssue(it.id, { assignedTo: e.target.value }) },
                      React.createElement('option', { value: '' }, 'Select Assignee'),
                      assigneeOptions.map((opt) => React.createElement('option', { key: opt, value: opt }, opt)),
                      contractors.map((c) => React.createElement('option', { key: `Contractor:${c.contractorId}`, value: `Contractor:${c.contractorId}` }, `${c.name || c.contractorId} (${c.specialization || 'General'})`)),
                      (it.interestedContractors || []).map((cid) => {
                        const c = contractors.find((x) => x.contractorId === cid);
                        const label = c ? `${c.name || c.contractorId} (Interested)` : `Contractor:${cid} (Interested)`;
                        return React.createElement('option', { key: `Interested:${cid}`, value: `Contractor:${cid}` }, label);
                      })
                    ),
                    React.createElement('select', { className: 'select', value: it.status, onChange: (e) => updateIssue(it.id, { status: e.target.value }) },
                      React.createElement('option', { value: 'Pending' }, 'Pending'),
                      React.createElement('option', { value: 'In Progress' }, 'In Progress'),
                      React.createElement('option', { value: 'Resolved' }, 'Resolved')
                    ),
                    (() => {
                      const selected = it.assignedTo && it.assignedTo.startsWith('Contractor:') ? it.assignedTo.replace('Contractor:', '') : (it.interestedContractors || [])[0];
                      return selected ? React.createElement('a', { className: 'btn', href: `#/contractor/${selected}?issueId=${it.id}` }, 'View Contractor') : null;
                    })()
                  )
                )
              )
            ))
          )
        )
      )
    )
  );
}

function ContractorDashboard({ allIssues, search, setSearch }) {
  const { contractorProfile, setContractorProfile, userId, expressInterest, withdrawInterest, upsertContractor } = useApp();
  const [profile, setProfile] = useState({ name: contractorProfile.name || '', location: contractorProfile.location || '', specialization: contractorProfile.specialization || '' });
  useEffect(() => {
    const updated = { ...contractorProfile, contractorId: userId, ...profile };
    setContractorProfile(updated);
    upsertContractor(updated);
  }, [profile.name, profile.location, profile.specialization]);
  const unassigned = allIssues;
  const isInterested = (it) => (it.interestedContractors || []).includes(userId);
  return (
    React.createElement('div', { className: 'page' },
      React.createElement('div', { className: 'toolbar' },
        React.createElement('input', { className: 'input search', placeholder: 'Search by ID, type or keyword', value: search, onChange: (e) => setSearch(e.target.value) })
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('h3', null, 'Your Profile'),
        React.createElement('div', { className: 'form' },
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Your name'),
            React.createElement('input', { className: 'input', value: profile.name, placeholder: 'e.g., Ramesh Kumar', onChange: (e) => setProfile((p) => ({ ...p, name: e.target.value })) })
          ),
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Current location'),
            React.createElement('input', { className: 'input', value: profile.location, placeholder: 'e.g., Koramangala, BLR', onChange: (e) => setProfile((p) => ({ ...p, location: e.target.value })) })
          ),
          React.createElement('div', { className: 'field' },
            React.createElement('label', { className: 'label' }, 'Specialization'),
            React.createElement('input', { className: 'input', value: profile.specialization, placeholder: 'e.g., Road repairs, Electrical', onChange: (e) => setProfile((p) => ({ ...p, specialization: e.target.value })) })
          )
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('div', { className: 'section' },
        React.createElement('h3', null, 'City Issues'),
        React.createElement('div', { className: 'issue-grid' },
          unassigned.length === 0 ? React.createElement('div', { className: 'placeholder' }, 'No issues found') :
            unassigned.map((it) => (
              React.createElement('div', { key: it.id, className: 'issue-card' },
                React.createElement('div', { className: 'row' },
                  React.createElement('a', { href: `#/issue/${it.id}` }, React.createElement('strong', null, it.id)),
                  React.createElement('span', { className: `status ${it.status.toLowerCase().replace(' ', '')}` }, it.status),
                  React.createElement('span', { className: 'right muted' }, it.assignedTo ? `Assigned to ${it.assignedTo}` : 'Unassigned')
                ),
                React.createElement('div', { className: 'muted' }, `${it.type} • ${it.location}`),
                React.createElement('div', { className: 'row' },
                  !it.assignedTo && !isInterested(it) && React.createElement('button', { className: 'btn', onClick: () => expressInterest(it.id, userId) }, 'Express Interest'),
                  !it.assignedTo && isInterested(it) && React.createElement('button', { className: 'btn btn-outline' }, 'Interest Sent'),
                  it.assignedTo && React.createElement('span', { className: 'badge' }, 'Assigned')
                )
              )
            ))
        )
      )
    )
  );
}

function DashboardPage() {
  const { selectedCity, role, issues } = useApp();
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (!selectedCity) window.location.hash = '/';
    else if (!role) window.location.hash = '/login';
  }, [selectedCity, role]);
  const filtered = useMemo(() => {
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
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, 'Issue Dashboard'),
        React.createElement('p', null, `${role} • ${selectedCity}`)
      ),
      role === 'Citizen' && React.createElement(CitizenDashboard, { allIssues: filtered, search, setSearch }) ||
      role === 'Municipality Staff' && React.createElement(MunicipalityDashboard, { allIssues: filtered, search, setSearch }) ||
      role === 'Contractor' && React.createElement(ContractorDashboard, { allIssues: filtered, search, setSearch })
    )
  );
}

function IssueDetailPage({ issueId }) {
  const { issues, upvoteIssue, role, updateIssue, assigneeOptions, userId, expressInterest, withdrawInterest, contractors } = useApp();
  const issue = issues.find((i) => i.id === issueId);
  if (!issue) return React.createElement('div', { className: 'container' }, React.createElement('div', { className: 'section' }, 'Issue not found'));
  const isInterested = (issue.interestedContractors || []).includes(userId);
  const assignedLabel = (() => {
    if (issue.assignedTo && issue.assignedTo.startsWith('Contractor:')) {
      const id = issue.assignedTo.replace('Contractor:', '');
      const c = contractors.find((x) => x.contractorId === id);
      return c ? (c.name || c.contractorId) : issue.assignedTo;
    }
    return issue.assignedTo || '';
  })();
  return (
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, issue.id),
        React.createElement('p', null, `${issue.type} • ${issue.location}`)
      ),
      React.createElement('div', { className: 'section' },
        React.createElement('div', { className: 'row' },
          React.createElement('span', { className: `status ${issue.status.toLowerCase().replace(' ', '')}` }, issue.status),
          React.createElement('span', { className: 'badge' }, `Upvotes: ${issue.upvotes || 0}`),
          React.createElement('span', { className: 'badge' }, issue.assignedTo ? `Assigned to: ${assignedLabel}` : 'Unassigned'),
          React.createElement('span', { className: 'right muted' }, `Reported by ${issue.reporterName || issue.reporterId}`)
        ),
        issue.photoUrl ? React.createElement('img', { src: issue.photoUrl, alt: issue.id, style: { width: '100%', borderRadius: 8, border: '1px solid var(--border)', marginTop: 10 } }) : null,
        issue.description ? React.createElement('div', { style: { marginTop: 10 } }, issue.description) : null,
        React.createElement('div', { className: 'spacer' }),
        React.createElement('div', { className: 'row' },
          role === 'Citizen' && React.createElement('button', { className: 'btn', onClick: () => upvoteIssue(issue.id) }, 'Upvote'),
          role === 'Municipality Staff' && React.createElement(React.Fragment, null,
            React.createElement('select', { className: 'select', value: issue.assignedTo || '', onChange: (e) => updateIssue(issue.id, { assignedTo: e.target.value }) },
              React.createElement('option', { value: '' }, 'Select Assignee'),
              assigneeOptions.map((opt) => React.createElement('option', { key: opt, value: opt }, opt)),
              contractors.map((c) => React.createElement('option', { key: `Contractor:${c.contractorId}`, value: `Contractor:${c.contractorId}` }, `${c.name || c.contractorId} (${c.specialization || 'General'})`))
            ),
            React.createElement('select', { className: 'select', value: issue.status, onChange: (e) => updateIssue(issue.id, { status: e.target.value }) },
              React.createElement('option', { value: 'Pending' }, 'Pending'),
              React.createElement('option', { value: 'In Progress' }, 'In Progress'),
              React.createElement('option', { value: 'Resolved' }, 'Resolved')
            ),
            issue.assignedTo && issue.assignedTo.startsWith('Contractor:') && React.createElement('a', { className: 'btn', href: `#/contractor/${issue.assignedTo.replace('Contractor:', '')}?issueId=${issue.id}` }, 'View Contractor')
          )
        )
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('a', { className: 'btn', href: '#/dashboard' }, 'Back to Dashboard')
    )
  );
}

function ContractorDetailPage({ contractorId, issueId }) {
  const { contractors, updateIssue, issues } = useApp();
  const contractor = contractors.find((c) => c.contractorId === contractorId);
  const issue = issues.find((i) => i.id === issueId);
  if (!contractor) return React.createElement('div', { className: 'container' }, React.createElement('div', { className: 'section' }, 'Contractor not found'));
  return (
    React.createElement('div', { className: 'container' },
      React.createElement('div', { className: 'hero' },
        React.createElement('h1', null, contractor.name || contractor.contractorId),
        React.createElement('p', null, `${contractor.specialization || 'General'} • ${contractor.location || 'Unknown location'}`)
      ),
      React.createElement('div', { className: 'section' },
        React.createElement('div', { className: 'row' },
          React.createElement('div', { className: 'badge' }, `ID: ${contractor.contractorId}`),
          issue ? React.createElement('span', { className: 'right muted' }, `For issue ${issueId}`) : null
        ),
        issue ? React.createElement('div', { className: 'row', style: { marginTop: 10 } },
          React.createElement('button', { className: 'btn btn-primary', onClick: () => updateIssue(issueId, { assignedTo: `Contractor:${contractorId}`, status: 'In Progress' }) }, 'Accept'),
          React.createElement('button', { className: 'btn btn-outline', onClick: () => updateIssue(issueId, { assignedTo: '' }) }, 'Reject')
        ) : null
      ),
      React.createElement('div', { className: 'spacer' }),
      React.createElement('a', { className: 'btn', href: '#/dashboard' }, 'Back to Dashboard')
    )
  );
}

function Router() {
  const [hash] = useHashLocation();
  const issueMatch = hash.startsWith('/issue/') ? hash.split('/issue/')[1] : '';
  const contractorMatch = hash.startsWith('/contractor/') ? hash.split('/contractor/')[1] : '';
  let contractorId = '';
  let issueId = '';
  if (contractorMatch) {
    const [id, query] = contractorMatch.split('?');
    contractorId = id;
    if (query && query.includes('issueId=')) {
      issueId = decodeURIComponent((query.split('issueId=')[1] || '').split('&')[0] || '');
    }
  }
  return (
    React.createElement(React.Fragment, null,
      React.createElement(Navbar, null),
      hash === '/' && React.createElement(LandingPage, null),
      hash === '/login' && React.createElement(LoginPage, null),
      hash === '/report' && React.createElement(ReportIssuePage, null),
      hash === '/dashboard' && React.createElement(DashboardPage, null),
      issueMatch && React.createElement(IssueDetailPage, { issueId: issueMatch }),
      contractorId && React.createElement(ContractorDetailPage, { contractorId, issueId })
    )
  );
}

function App() { return React.createElement(AppProvider, null, React.createElement(Router, null)); }

ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App, null));



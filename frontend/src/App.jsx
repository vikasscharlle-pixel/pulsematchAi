import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { HeartPulse, Activity } from 'lucide-react';
import { HospitalView } from './HospitalView';
import { DonorView } from './DonorView';
import { BloodBankView, AdminView } from './BloodBankAdminViews';

const AI_API = 'http://127.0.0.1:8000';

export default function App() {
  const [role, setRole] = useState('hospital');
  const [profiles, setProfiles] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [matches, setMatches] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  const [reqBlood, setReqBlood] = useState('O-');
  const [reqUnits, setReqUnits] = useState(2);
  const [reqPriority, setReqPriority] = useState('Critical');
  const [reqDesc, setReqDesc] = useState('Emergency trauma surgery - ICU Bed 4');
  const [radiusUsed, setRadiusUsed] = useState(null);

  const [extDate, setExtDate] = useState('');
  const [extType, setExtType] = useState('Blood Camp');
  const [extLoc, setExtLoc] = useState('Indiranagar Hall');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const fetchShortage = async (invList) => {
    try {
      const res = await fetch(`${AI_API}/predict-shortage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventory: invList.map(i => ({ blood_group: i.blood_group, units: i.units })),
          is_festival_season: true,
          is_outbreak_alert: true
        })
      });
      const data = await res.json();
      if (data.predictions) setForecast(data.predictions);
    } catch (e) { console.error(e); }
  };

  const loadData = async () => {
    const [{ data: p }, { data: i }, { data: r }, { data: m }] = await Promise.all([
      supabase.from('profiles').select('*').order('name'),
      supabase.from('inventory').select('*').order('id'),
      supabase.from('requests').select('*').order('created_at', { ascending: false }),
      supabase.from('matches').select('*').order('ai_score', { ascending: false })
    ]);
    if (p) setProfiles(p);
    if (i) { setInventory(i); fetchShortage(i); }
    if (r) setRequests(r);
    if (m) setMatches(m);
  };

  useEffect(() => {
    loadData();
    const ch = supabase.channel('live').on('postgres_changes', { event: '*', schema: 'public' }, loadData).subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  const hospital = profiles.find(p => p.id === '11111111-1111-1111-1111-111111111111') || {};
  const donor1 = profiles.find(p => p.id === 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1') || {};
  const donor2 = profiles.find(p => p.id === 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2') || {};
  const activeDonor = role === 'donor2' ? donor2 : donor1;
  const donors = profiles.filter(p => p.role === 'donor');

  const getElig = (d) => {
    if (!d) return { ok: true, days: 90, left: 0 };
    const diff = Math.floor((new Date() - new Date(d)) / 86400000);
    return { ok: diff >= 90, days: Math.min(90, Math.max(0, diff)), left: Math.max(0, 90 - diff) };
  };

  const createEmergency = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: req, error } = await supabase.from('requests').insert([{
        hospital_id: hospital.id, hospital_name: hospital.name || 'Manipal Hospital',
        blood_group: reqBlood, units: reqUnits, priority: reqPriority,
        patient_desc: reqDesc, status: 'Open', lat: hospital.lat || 12.9583, lng: hospital.lng || 77.6484
      }]).select().single();
      if (error) throw error;

      const res = await fetch(`${AI_API}/rank-donors`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospital_lat: hospital.lat || 12.9583, hospital_lng: hospital.lng || 77.6484,
          required_blood_group: reqBlood,
          donors: donors.map(d => ({
            id: d.id, name: d.name, blood_group: d.blood_group, phone: d.phone,
            lat: d.lat, lng: d.lng, last_donation_date: d.last_donation_date,
            total_donations: d.total_donations || 0, total_requests: d.total_requests || 0,
            accepted_requests: d.accepted_requests || 0
          }))
        })
      });
      const ai = await res.json();
      setRadiusUsed(ai.radius_used_km);

      if (ai.matches?.length) {
        await supabase.from('matches').insert(ai.matches.map(m => ({
          request_id: req.id, donor_id: m.id, donor_name: m.name, donor_phone: m.phone,
          blood_group: m.blood_group, distance_km: m.distance_km, ai_score: m.ai_score, status: 'notified'
        })));
        notify(`Broadcasted to ${ai.matches.length} AI-ranked donors (${ai.radius_used_km} km)!`);
      } else {
        notify('No eligible donors found within 30 km.');
      }
      loadData();
    } catch (err) { notify(`Error: ${err.message}`); }
    setLoading(false);
  };

  const approveDonor = async (m) => {
    await supabase.from('matches').update({ status: 'approved' }).eq('id', m.id);
    await supabase.from('matches').update({ status: 'standby' }).eq('request_id', m.request_id).neq('id', m.id).in('status', ['accepted', 'notified']);
    await supabase.from('requests').update({ status: 'In Progress' }).eq('id', m.request_id);
    notify(`Approved ${m.donor_name}. Others set to Standby.`);
    loadData();
  };

  const stepStatus = async (m, next, reason = null) => {
    await supabase.from('matches').update(reason ? { status: next, rejection_reason: reason } : { status: next }).eq('id', m.id);
    if (next === 'completed') {
      await supabase.from('requests').update({ status: 'Closed' }).eq('id', m.request_id);
      const dObj = profiles.find(p => p.id === m.donor_id);
      await supabase.from('profiles').update({
        last_donation_date: new Date().toISOString().split('T')[0],
        total_donations: (dObj?.total_donations || 0) + 1
      }).eq('id', m.donor_id);
      notify(`Donation Complete! ${m.donor_name}'s 90-day cooldown started.`);
    } else {
      notify(`Status updated to ${next.toUpperCase()}`);
    }
    loadData();
  };

  const donorReply = async (id, status) => {
    await supabase.from('matches').update({ status }).eq('id', id);
    notify(status === 'accepted' ? 'Request Accepted!' : 'Request Declined.');
    loadData();
  };

  const saveExternal = async (e) => {
    e.preventDefault();
    if (!extDate) return;
    await supabase.from('external_donations').insert([{ donor_id: activeDonor.id, donation_date: extDate, donation_type: extType, location: extLoc }]);
    await supabase.from('profiles').update({ last_donation_date: extDate, total_donations: (activeDonor.total_donations || 0) + 1 }).eq('id', activeDonor.id);
    setExtDate('');
    notify('External donation logged & 90-day eligibility updated!');
    loadData();
  };

  const changeStock = async (id, units, delta) => {
    await supabase.from('inventory').update({ units: Math.max(0, units + delta) }).eq('id', id);
    loadData();
  };

  const verifyOrg = async (id, is_verified) => {
    await supabase.from('profiles').update({ is_verified }).eq('id', id);
    notify(is_verified ? 'Organization Approved!' : 'Verification Revoked.');
    loadData();
  };

  const latestReq = requests[0];
  const latestMatches = latestReq ? matches.filter(m => m.request_id === latestReq.id) : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-rose-600 p-2 rounded-lg"><HeartPulse className="w-6 h-6 text-white" /></div>
          <div>
            <h1 className="text-lg font-bold text-white">PulseMatch <span className="text-rose-500">AI</span></h1>
            <p className="text-xs text-slate-400">Predict. Match. Save Lives.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          {[['hospital', 'Hospital (Manipal)'], ['donor1', 'Donor 1 (Rahul)'], ['donor2', 'Donor 2 (Arjun)'], ['blood_bank', 'Blood Bank (AI)'], ['admin', 'Admin']].map(([id, label]) => (
            <button key={id} onClick={() => setRole(id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${role === id ? 'bg-rose-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-rose-500 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Activity className="w-4 h-4 text-rose-500" /> {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto p-6">
        {role === 'hospital' && (
          <HospitalView {...{ requests, donors, getElig, radiusUsed, reqBlood, setReqBlood, reqUnits, setReqUnits, reqPriority, setReqPriority, reqDesc, setReqDesc, createEmergency, loading, latestReq, latestMatches, approveDonor, stepStatus }} />
        )}
        {(role === 'donor1' || role === 'donor2') && (
          <DonorView {...{ activeDonor, matches, getElig, extDate, setExtDate, extType, setExtType, extLoc, setExtLoc, saveExternal, donorReply }} />
        )}
        {role === 'blood_bank' && (
          <BloodBankView {...{ inventory, changeStock, forecast, notify }} />
        )}
        {role === 'admin' && (
          <AdminView {...{ profiles, verifyOrg }} />
        )}
      </main>
    </div>
  );
}

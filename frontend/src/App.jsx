import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { HeartPulse, Activity } from 'lucide-react';
import { HospitalView } from './HospitalView';
import { DonorView } from './DonorView';
import { BloodBankView, AdminView } from './BloodBankAdminViews';
import { AnalyticsView } from './AnalyticsView';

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
          inventory: invList.map(i => ({
            blood_group: i.blood_group,
            units: i.units
          })),
          is_festival_season: true,
          is_outbreak_alert: true
        })
      });

      const data = await res.json();
      if (data.predictions) setForecast(data.predictions);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async () => {
    const [{ data: p }, { data: i }, { data: r }, { data: m }] =
      await Promise.all([
        supabase.from('profiles').select('*').order('name'),
        supabase.from('inventory').select('*').order('id'),
        supabase.from('requests').select('*').order('created_at', { ascending: false }),
        supabase.from('matches').select('*').order('ai_score', { ascending: false })
      ]);

    if (p) setProfiles(p);
    if (i) {
      setInventory(i);
      fetchShortage(i);
    }
    if (r) setRequests(r);
    if (m) setMatches(m);
  };

  useEffect(() => {
    loadData();

    const ch = supabase
      .channel('live')
      .on('postgres_changes', { event: '*', schema: 'public' }, loadData)
      .subscribe();

    return () => supabase.removeChannel(ch);
  }, []);

  const hospital =
    profiles.find(p => p.id === '11111111-1111-1111-1111-111111111111') || {};

  const donor1 =
    profiles.find(p => p.id === 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1') || {};

  const donor2 =
    profiles.find(p => p.id === 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2') || {};

  const activeDonor = role === 'donor2' ? donor2 : donor1;
  const donors = profiles.filter(p => p.role === 'donor');

  const getElig = (d) => {
    if (!d) return { ok: true, days: 90, left: 0 };

    const donationDate = new Date(`${d}T00:00:00`);
    const today = new Date();

    donationDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(donationDate.getTime()) || donationDate > today) {
      return { ok: false, days: 0, left: 90 };
    }

    const diff = Math.floor((today - donationDate) / 86400000);

    return {
      ok: diff >= 90,
      days: Math.min(90, diff),
      left: Math.max(0, 90 - diff)
    };
  };

  const createEmergency = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: req, error } = await supabase
        .from('requests')
        .insert([{
          hospital_id: hospital.id,
          hospital_name: hospital.name || 'Manipal Hospital',
          blood_group: reqBlood,
          units: reqUnits,
          priority: reqPriority,
          patient_desc: reqDesc,
          status: 'Open',
          lat: hospital.lat || 12.9583,
          lng: hospital.lng || 77.6484
        }])
        .select()
        .single();

      if (error) throw error;

      const res = await fetch(`${AI_API}/rank-donors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospital_lat: hospital.lat || 12.9583,
          hospital_lng: hospital.lng || 77.6484,
          required_blood_group: reqBlood,
          donors: donors.map(d => ({
            id: d.id,
            name: d.name,
            blood_group: d.blood_group,
            phone: d.phone,
            lat: d.lat,
            lng: d.lng,
            last_donation_date: d.last_donation_date,
            total_donations: d.total_donations || 0,
            total_requests: d.total_requests || 0,
            accepted_requests: d.accepted_requests || 0
          }))
        })
      });

      const ai = await res.json();
      setRadiusUsed(ai.radius_used_km);

      if (ai.matches?.length) {
        const { error: matchError } = await supabase
          .from('matches')
          .insert(ai.matches.map(m => ({
            request_id: req.id,
            donor_id: m.id,
            donor_name: m.name,
            donor_phone: m.phone,
            blood_group: m.blood_group,
            distance_km: m.distance_km,
            ai_score: m.ai_score,
            status: 'notified'
          })));

        if (matchError) throw matchError;

        notify(`Broadcasted to ${ai.matches.length} AI-ranked donors (${ai.radius_used_km} km)!`);
      } else {
        notify('No eligible donors found within 30 km.');
      }

      await loadData();
    } catch (err) {
      notify(`Error: ${err.message}`);
    }

    setLoading(false);
  };
  const activateNextStandby = async (requestId, excludedMatchId) => {
    const { data: requestMatches, error } = await supabase
      .from('matches')
      .select('*')
      .eq('request_id', requestId)
      .order('ai_score', { ascending: false });

    if (error) {
      notify(`Could not find standby donors: ${error.message}`);
      return;
    }

    const nextDonor = (requestMatches || []).find(candidate => {
      if (candidate.id === excludedMatchId) return false;
      if (!['standby', 'notified'].includes(candidate.status)) return false;
      const donor = profiles.find(p => p.id === candidate.donor_id);
      return donor && getElig(donor.last_donation_date).ok;
    });

    if (!nextDonor) {
      notify('No eligible standby donors are available.');
      return;
    }

    await supabase.from('matches').update({ status: 'notified' }).eq('id', nextDonor.id);
    notify(`Next donor activated: ${nextDonor.donor_name}`);
    await loadData();
  };

  const approveDonor = async (m) => {
    const donor = profiles.find(p => p.id === m.donor_id);
    if (!donor || !getElig(donor.last_donation_date).ok) {
      notify('This donor is not eligible to donate.');
      return;
    }

    await supabase.from('matches').update({ status: 'approved' }).eq('id', m.id);
    await supabase
      .from('matches')
      .update({ status: 'standby' })
      .eq('request_id', m.request_id)
      .neq('id', m.id)
      .in('status', ['accepted', 'notified']);

    await supabase.from('requests').update({ status: 'Assigned' }).eq('id', m.request_id);
    notify(`Approved ${m.donor_name}! Other candidates moved to standby.`);
    await loadData();
  };

  const stepStatus = async (m, newStatus, reason = '') => {
    await supabase.from('matches').update({ status: newStatus, reject_reason: reason }).eq('id', m.id);

    if (newStatus === 'rejected') {
      notify(`${m.donor_name} marked rejected. Activating next standby donor...`);
      await activateNextStandby(m.request_id, m.id);
      return;
    }

    if (newStatus === 'completed') {
      const todayStr = new Date().toISOString().split('T')[0];
      const donor = profiles.find(p => p.id === m.donor_id);
      await supabase.from('profiles').update({
        last_donation_date: todayStr,
        total_donations: (donor?.total_donations || 0) + 1
      }).eq('id', m.donor_id);

      await supabase.from('requests').update({ status: 'Closed' }).eq('id', m.request_id);
      notify(`Donation completed! ${m.donor_name}'s 90-day cooldown started.`);
    } else {
      notify(`Donor status updated to ${newStatus.toUpperCase()}`);
    }

    await loadData();
  };

  const donorReply = async (matchId, reply) => {
    const match = matches.find(m => m.id === matchId);
    await supabase.from('matches').update({ status: reply }).eq('id', matchId);
    notify(reply === 'accepted' ? 'Thank you! Hospital has been notified.' : 'Declined. Activating next standby donor.');
    if (reply === 'rejected' && match) {
      await activateNextStandby(match.request_id, matchId);
      return;
    }
    await loadData();
  };

  const saveExternal = async (e) => {
    e.preventDefault();
    if (!extDate) return;
    await supabase.from('profiles').update({
      last_donation_date: extDate,
      total_donations: (activeDonor.total_donations || 0) + 1
    }).eq('id', activeDonor.id);
    notify(`External donation (${extType} at ${extLoc}) saved! 90-day timer updated.`);
    setExtDate('');
    await loadData();
  };

  const changeStock = async (id, currentUnits, delta) => {
    const nextUnits = Math.max(0, currentUnits + delta);
    await supabase.from('inventory').update({ units: nextUnits }).eq('id', id);
    await loadData();
  };

  const verifyOrg = async (id, nextState) => {
    await supabase.from('profiles').update({ is_verified: nextState }).eq('id', id);
    notify(nextState ? 'Organization approved & verified!' : 'Verification revoked.');
    await loadData();
  };

  const latestReq = requests[0] || null;
  const latestMatches = latestReq ? matches.filter(m => m.request_id === latestReq.id) : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/30">
            <HeartPulse className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">
              PulseMatch <span className="text-rose-500">AI</span>
            </h1>
            <p className="text-xs text-slate-400">Predict. Match. Save Lives.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          {[
            ['hospital', 'Hospital (Manipal)'],
            ['donor1', 'Donor 1 (Rahul)'],
            ['donor2', 'Donor 2 (Arjun)'],
            ['blood_bank', 'Blood Bank (AI)'],
            ['analytics', 'AI Analytics'],
            ['admin', 'Admin']
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRole(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                role === id
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-rose-500 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Activity className="w-4 h-4 text-rose-500" />
          {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto p-6">
        {role === 'hospital' && (
          <HospitalView {...{
            requests,
            donors,
            getElig,
            radiusUsed,
            reqBlood,
            setReqBlood,
            reqUnits,
            setReqUnits,
            reqPriority,
            setReqPriority,
            reqDesc,
            setReqDesc,
            createEmergency,
            loading,
            latestReq,
            latestMatches,
            approveDonor,
            stepStatus
          }} />
        )}

        {(role === 'donor1' || role === 'donor2') && (
          <DonorView {...{
            activeDonor,
            matches,
            getElig,
            extDate,
            setExtDate,
            extType,
            setExtType,
            extLoc,
            setExtLoc,
            saveExternal,
            donorReply
          }} />
        )}

        {role === 'blood_bank' && (
          <BloodBankView {...{ inventory, changeStock, forecast, notify }} />
        )}

        {role === 'analytics' && (
          <AnalyticsView donors={donors} requests={requests} notify={notify} />
        )}

        {role === 'admin' && (
          <AdminView {...{ profiles, verifyOrg }} />
        )}
      </main>
    </div>
  );
}

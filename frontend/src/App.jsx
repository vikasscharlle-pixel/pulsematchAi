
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
  const [rareBloodResults, setRareBloodResults] = useState([]);
  const [rareBloodLoading, setRareBloodLoading] = useState(false);
  const [componentResult, setComponentResult] = useState(null);
  const [componentLoading, setComponentLoading] = useState(false);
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

  // ENGINE: AI SHORTAGE FORECAST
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

      if (data.predictions) {
        setForecast(data.predictions);
      }
    } catch (e) {
      console.error('Shortage prediction error:', e);
    }
  };

  // ENGINE 7: RARE BLOOD GROUP ANOMALY DETECTION
  const fetchRareBlood = async (invList, requestList) => {
    try {
      setRareBloodLoading(true);

      const observations = invList.map(item => {
        const groupRequests = requestList.filter(
          req => req.blood_group === item.blood_group
        );

        return {
          blood_group: item.blood_group,
          request_count: groupRequests.length,
          units_requested: groupRequests.reduce(
            (total, req) => total + Number(req.units || 0),
            0
          ),
          current_stock: Number(item.units || 0)
        };
      });

      const res = await fetch(`${AI_API}/rare-blood/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ observations })
      });

      if (!res.ok) {
        throw new Error(`Rare Blood API error: ${res.status}`);
      }

      const data = await res.json();
      setRareBloodResults(data.results || []);

    } catch (error) {
      console.error('Rare Blood AI error:', error);
      setRareBloodResults([]);
    } finally {
      setRareBloodLoading(false);
    }
  };

  // LOAD LIVE SUPABASE DATA
  const loadData = async () => {
    const [
      { data: p },
      { data: i },
      { data: r },
      { data: m }
    ] = await Promise.all([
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

    // SEND LIVE INVENTORY AND REQUESTS TO ENGINE 7
    if (i && r) {
      fetchRareBlood(i, r);
    }
  };

  // REAL-TIME SUPABASE SUBSCRIPTION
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

  // DONOR ELIGIBILITY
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

  // CREATE EMERGENCY REQUEST + ENGINE 8
  const createEmergency = async (e, clinicalData = {}) => {
    e.preventDefault();
    setLoading(true);

    try {
      // STEP 1: SAVE REQUEST
      const { data: req, error } = await supabase
        .from('requests')
        .insert([{
          hospital_id: hospital.id,
          hospital_name: hospital.name || 'Manipal Hospital',
          blood_group: reqBlood,
          units: reqUnits,
          priority: reqPriority,
          patient_desc: reqDesc,
          clinical_data: clinicalData,
          status: 'Open',
          lat: hospital.lat || 12.9583,
          lng: hospital.lng || 77.6484
        }])
        .select()
        .single();

      if (error) throw error;

      // STEP 2: ENGINE 8 - COMPONENT RECOMMENDATION
      setComponentResult(null);
      setComponentLoading(true);

      try {
        const componentResponse = await fetch(`${AI_API}/component/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clinical_data: clinicalData })
        });

        if (!componentResponse.ok) {
          throw new Error(`Component API error: ${componentResponse.status}`);
        }

        const componentData = await componentResponse.json();
        setComponentResult(componentData);

      } catch (componentError) {
        console.error('Engine 8 error:', componentError);

        setComponentResult({
          engine: 'Engine 8 - Blood Component Recommendation',
          status: 'unavailable',
          recommendations: [],
          message: 'Engine 8 could not be reached. Donor matching will continue.',
          clinical_review_required: true
        });

      } finally {
        setComponentLoading(false);
      }

      // STEP 3: DONOR RANKING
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

      if (!res.ok) {
        throw new Error(`Donor ranking API error: ${res.status}`);
      }

      const ai = await res.json();
      setRadiusUsed(ai.radius_used_km);

      // STEP 4: SAVE RANKED DONORS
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
    } finally {
      setLoading(false);
    }
  };

  // ACTIVATE NEXT ELIGIBLE STANDBY DONOR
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

    const { error: updateError } = await supabase
      .from('matches')
      .update({ status: 'notified' })
      .eq('id', nextDonor.id);

    if (updateError) {
      notify(`Could not activate next donor: ${updateError.message}`);
      return;
    }

    notify(`Next donor activated: ${nextDonor.donor_name}`);
    await loadData();
  };

  // APPROVE SELECTED DONOR
  const approveDonor = async (m) => {
    const donor = profiles.find(p => p.id === m.donor_id);

    if (!donor || !getElig(donor.last_donation_date).ok) {
      notify('This donor is not eligible to donate.');
      return;
    }

    if (!['accepted', 'standby', 'notified'].includes(m.status)) {
      notify('This donor cannot be approved at this stage.');
      return;
    }

    const { error } = await supabase
      .from('matches')
      .update({ status: 'approved' })
      .eq('id', m.id);

    if (error) {
      notify(`Approval failed: ${error.message}`);
      return;
    }

    const { error: standbyError } = await supabase
      .from('matches')
      .update({ status: 'standby' })
      .eq('request_id', m.request_id)
      .neq('id', m.id)
      .in('status', ['accepted', 'notified']);

    if (standbyError) {
      notify(`Standby update failed: ${standbyError.message}`);
      await loadData();
      return;
    }

    const { error: requestError } = await supabase
      .from('requests')
      .update({ status: 'In Progress' })
      .eq('id', m.request_id);

    if (requestError) {
      notify(`Request update failed: ${requestError.message}`);
      return;
    }

    notify(`Approved ${m.donor_name}. Others moved to standby.`);
    await loadData();
  };

  // CLINICAL DONOR LIFECYCLE
  const stepStatus = async (m, next, reason = null) => {
    if (m.status === next) {
      notify(`Donor is already ${next.toUpperCase()}.`);
      return;
    }

    const allowedTransitions = {
      approved: ['travelling'],
      travelling: ['arrived'],
      arrived: ['screening'],
      screening: ['completed', 'rejected']
    };

    if (!allowedTransitions[m.status]?.includes(next)) {
      notify(`Invalid status change: ${m.status} to ${next}.`);
      return;
    }

    if (next === 'rejected' && !reason) {
      notify('Please provide a screening failure reason.');
      return;
    }

    const updateData = reason
      ? { status: next, rejection_reason: reason }
      : { status: next };

    const { error } = await supabase
      .from('matches')
      .update(updateData)
      .eq('id', m.id);

    if (error) {
      notify(`Status update failed: ${error.message}`);
      return;
    }

    if (next === 'rejected') {
      notify(`${m.donor_name} failed screening: ${reason}.`);
      await activateNextStandby(m.request_id, m.id);
      await loadData();
      return;
    }

    if (next === 'completed') {
      const donor = profiles.find(p => p.id === m.donor_id);

      const { error: requestError } = await supabase
        .from('requests')
        .update({ status: 'Closed' })
        .eq('id', m.request_id);

      if (requestError) {
        notify(`Could not close request: ${requestError.message}`);
        await loadData();
        return;
      }

      const { error: donorError } = await supabase
        .from('profiles')
        .update({
          last_donation_date: new Date().toISOString().split('T')[0],
          total_donations: (donor?.total_donations || 0) + 1
        })
        .eq('id', m.donor_id);

      if (donorError) {
        notify(`Donation completed, but donor profile update failed: ${donorError.message}`);
        await loadData();
        return;
      }

      notify(`Donation completed! ${m.donor_name}'s 90-day cooldown has started.`);
      await loadData();
      return;
    }

    notify(`Donor status updated to ${next.toUpperCase()}.`);
    await loadData();
  };

  // DONOR ACCEPTS OR DECLINES EMERGENCY ALERT
  const donorReply = async (id, status) => {
    const match = matches.find(m => m.id === id);

    if (!match) {
      notify('Request not found. Please refresh.');
      return;
    }

    if (match.status !== 'notified') {
      notify('This emergency alert is no longer active.');
      return;
    }

    if (!['accepted', 'rejected'].includes(status)) {
      notify('Invalid donor response.');
      return;
    }

    if (status === 'accepted') {
      const donor = profiles.find(p => p.id === match.donor_id);

      if (!donor || !getElig(donor.last_donation_date).ok) {
        notify('You are not eligible yet. Please complete your 90-day recovery period.');
        return;
      }
    }

    const { error } = await supabase
      .from('matches')
      .update({ status })
      .eq('id', id);

    if (error) {
      notify(`Unable to update response: ${error.message}`);
      return;
    }

    if (status === 'rejected') {
      notify('Donor declined. Activating the next eligible donor...');
      await activateNextStandby(match.request_id, match.id);
    } else {
      notify('Emergency request accepted successfully!');
    }

    await loadData();
  };

  // RECORD EXTERNAL DONATION
  const saveExternal = async (e) => {
    e.preventDefault();

    if (!extDate) {
      notify('Please select the donation date.');
      return;
    }

    const { error: donationError } = await supabase
      .from('external_donations')
      .insert([{
        donor_id: activeDonor.id,
        donation_date: extDate,
        donation_type: extType,
        location: extLoc
      }]);

    if (donationError) {
      notify(`Could not save donation: ${donationError.message}`);
      return;
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        last_donation_date: extDate,
        total_donations: (activeDonor.total_donations || 0) + 1
      })
      .eq('id', activeDonor.id);

    if (profileError) {
      notify(`Donation saved, but profile update failed: ${profileError.message}`);
      return;
    }

    setExtDate('');
    notify('External donation logged and 90-day eligibility updated!');
    await loadData();
  };

  // UPDATE BLOOD STOCK
  const changeStock = async (id, units, delta) => {
    await supabase
      .from('inventory')
      .update({ units: Math.max(0, units + delta) })
      .eq('id', id);

    await loadData();
  };

  // VERIFY ORGANIZATION
  const verifyOrg = async (id, is_verified) => {
    await supabase
      .from('profiles')
      .update({ is_verified })
      .eq('id', id);

    notify(is_verified ? 'Organization Approved!' : 'Verification Revoked.');
    await loadData();
  };

  const latestReq = requests[0];

  const latestMatches = latestReq
    ? matches.filter(m => m.request_id === latestReq.id)
    : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 px-6 py-3 flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-2.5">
          <div className="bg-rose-600 p-2 rounded-lg">
            <HeartPulse className="w-6 h-6 text-white" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-white">
              PulseMatch <span className="text-rose-500">AI</span>
            </h1>
            <p className="text-xs text-slate-400">
              Predict. Match. Save Lives.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          {[
            ['hospital', 'Hospital (Manipal)'],
            ['donor1', 'Donor 1 (Rahul)'],
            ['donor2', 'Donor 2 (Arjun)'],
            ['blood_bank', 'Blood Bank (AI)'],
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
            stepStatus,
            componentResult,
            componentLoading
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
          <BloodBankView {...{
            inventory,
            changeStock,
            forecast,
            notify,
            rareBloodResults,
            rareBloodLoading
          }} />
        )}

        {role === 'admin' && (
          <AdminView {...{ profiles, verifyOrg }} />
        )}

      </main>
    </div>
  );
}

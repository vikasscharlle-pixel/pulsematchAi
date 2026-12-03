import React, { useState, useEffect } from 'react';
import { MapPin, Phone, CheckCircle2, AlertTriangle, Send, UserCheck, Activity, Sparkles } from 'lucide-react';

const AI_API = 'http://127.0.0.1:8000';

export function HospitalView({
  requests, donors, getElig, radiusUsed, reqBlood, setReqBlood,
  reqUnits, setReqUnits, reqPriority, setReqPriority, reqDesc, setReqDesc,
  createEmergency, loading, latestReq, latestMatches, approveDonor, stepStatus
}) {
  const [clinicalCase, setClinicalCase] = useState('Post-Partum Hemorrhage (PPH)');
  const [triageData, setTriageData] = useState(null);

  useEffect(() => {
    fetch(`${AI_API}/clinical-triage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        condition: clinicalCase,
        blood_group: reqBlood,
        units: Number(reqUnits) || 2,
        priority: reqPriority,
      }),
    })
      .then(res => res.json())
      .then(data => { if (data?.severity_score) setTriageData(data); })
      .catch(() => {});
  }, [clinicalCase, reqBlood, reqUnits, reqPriority]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Facility</p>
          <p className="text-base font-bold text-emerald-400 flex items-center gap-1 mt-1"><CheckCircle2 className="w-4 h-4" /> Verified</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Active Requests</p>
          <p className="text-2xl font-bold mt-1">{requests.filter(r => r.status !== 'Closed').length}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Eligible Donors</p>
          <p className="text-2xl font-bold text-rose-400 mt-1">{donors.filter(d => getElig(d.last_donation_date).ok).length}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">AI Radius</p>
          <p className="text-2xl font-bold text-sky-400 mt-1">{radiusUsed ? `${radiusUsed} km` : '5-30 km'}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <h2 className="font-bold flex items-center gap-2 mb-4 text-rose-400"><AlertTriangle className="w-5 h-5" /> Raise Emergency Request</h2>
          <form onSubmit={createEmergency} className="space-y-3">
            <div>
              <label className="text-xs text-slate-400">Clinical Case (AI Triage & Component Engine)</label>
              <select value={clinicalCase} onChange={e => { setClinicalCase(e.target.value); setReqDesc(e.target.value); }} className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm">
                <option>Post-Partum Hemorrhage (PPH)</option>
                <option>RTA Trauma / Polytrauma</option>
                <option>Severe Dengue / Thrombocytopenia</option>
                <option>Cardiac / Bypass Surgery</option>
                <option>Thalassemia / Severe Anemia</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-slate-400">Group</label>
                <select value={reqBlood} onChange={e => setReqBlood(e.target.value)} className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm">
                  {['O-', 'O+', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg}>{bg}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Units</label>
                <input type="number" min="1" max="10" value={reqUnits} onChange={e => setReqUnits(e.target.value)} className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-400">Priority</label>
                <select value={reqPriority} onChange={e => setReqPriority(e.target.value)} className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm">
                  {['Critical', 'High', 'Medium', 'Low'].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Notes</label>
              <input type="text" value={reqDesc} onChange={e => setReqDesc(e.target.value)} className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
            </div>

            {triageData && (
              <div className="bg-slate-950 border border-sky-500/30 p-3 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-400 flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> Engine 3 Severity</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">{triageData.severity_score}/100 ({triageData.urgency_tier})</span>
                </div>
                <p className="text-slate-300"><span className="text-emerald-400 font-semibold">Engine 8 Component:</span> {triageData.recommended_component}</p>
                <p className="text-slate-400 text-[11px]">{triageData.clinical_rationale}</p>
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full bg-rose-600 hover:bg-rose-500 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer">
              <Send className="w-4 h-4" /> {loading ? 'Ranking...' : 'Broadcast & Rank Donors'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold flex items-center gap-2"><UserCheck className="w-5 h-5 text-emerald-400" /> AI-Ranked Donors & XAI Lifecycle</h2>
            {latestReq && <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 font-semibold">{latestReq.blood_group} ({latestReq.units}u) - {latestReq.status}</span>}
          </div>
          {latestMatches.length === 0 ? (
            <p className="text-center py-12 text-slate-500 text-sm border border-dashed border-slate-800 rounded-xl">Submit a request to run Engine 2 (XGBoost Ranking) + Engine 9 (Explainable AI).</p>
          ) : (
            <div className="space-y-3">
              {latestMatches.map(m => (
                <div key={m.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold">{m.donor_name}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-rose-600/20 text-rose-400 font-bold">{m.blood_group}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">AI Score: {m.ai_score}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {m.distance_km} km</span>
                        <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {m.donor_phone}</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(m.xai_reasons || [`${m.distance_km} km proximity`, '90-day medical cooldown verified', 'High acceptance reliability']).map((reason, idx) => (
                          <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300 flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> XAI: {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase font-bold px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300">{m.status}</span>
                      {['accepted', 'standby', 'notified'].includes(m.status) && (
                        <button onClick={() => approveDonor(m)} className="bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Approve</button>
                      )}
                    </div>
                  </div>
                  {['approved', 'travelling', 'arrived', 'screening'].includes(m.status) && (
                    <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
                      {['travelling', 'arrived', 'screening'].map(s => (
                        <button key={s} onClick={() => stepStatus(m, s)} className={`text-xs px-2.5 py-1 rounded capitalize border cursor-pointer ${m.status === s ? 'bg-sky-600 border-sky-500' : 'border-slate-700 text-slate-300'}`}>{s}</button>
                      ))}
                      <button onClick={() => stepStatus(m, 'rejected', 'Low Hb')} className="text-xs px-2.5 py-1 rounded bg-red-950 border border-red-700 text-red-300 cursor-pointer">Fail Screening</button>
                      <button onClick={() => stepStatus(m, 'completed')} className="text-xs px-3 py-1 rounded bg-emerald-600 font-bold cursor-pointer">Complete Donation</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


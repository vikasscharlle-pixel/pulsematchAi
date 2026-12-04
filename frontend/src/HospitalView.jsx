
import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Send,
  UserCheck,
  Brain,
  Activity,
  Loader2
} from 'lucide-react';

export function HospitalView({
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
}) {
  const [diagnosis, setDiagnosis] = useState('');
  const [haemoglobin, setHaemoglobin] = useState('');
  const [plateletCount, setPlateletCount] = useState('');
  const [inr, setInr] = useState('');
  const [fibrinogen, setFibrinogen] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');

  const handleEmergencySubmit = (e) => {
    e.preventDefault();

    const clinicalData = {
      diagnosis,
      haemoglobin: haemoglobin === '' ? null : Number(haemoglobin),
      platelet_count: plateletCount === '' ? null : Number(plateletCount),
      inr: inr === '' ? null : Number(inr),
      fibrinogen: fibrinogen === '' ? null : Number(fibrinogen),
      clinical_notes: clinicalNotes
    };

    createEmergency(e, clinicalData);
  };

  return (
    <div className="space-y-6">

      {/* HOSPITAL OVERVIEW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Facility</p>
          <p className="text-base font-bold text-emerald-400 flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-4 h-4" /> Verified
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Active Requests</p>
          <p className="text-2xl font-bold mt-1">
            {requests.filter(r => r.status !== 'Closed').length}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">Eligible Donors</p>
          <p className="text-2xl font-bold text-rose-400 mt-1">
            {donors.filter(d => getElig(d.last_donation_date).ok).length}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <p className="text-xs text-slate-400">AI Radius</p>
          <p className="text-2xl font-bold text-sky-400 mt-1">
            {radiusUsed ? `${radiusUsed} km` : '5-30 km'}
          </p>
        </div>

      </div>

      <div className="grid lg:grid-cols-3 gap-6">

        {/* EMERGENCY REQUEST FORM */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">

          <h2 className="font-bold flex items-center gap-2 mb-4 text-rose-400">
            <AlertTriangle className="w-5 h-5" />
            Raise Emergency Request
          </h2>

          <form onSubmit={handleEmergencySubmit} className="space-y-3">

            <div>
              <label className="text-xs text-slate-400">Blood Group</label>
              <select
                value={reqBlood}
                onChange={e => setReqBlood(e.target.value)}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              >
                {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map(b => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-400">Units</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={reqUnits}
                  onChange={e => setReqUnits(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Priority</label>
                <select
                  value={reqPriority}
                  onChange={e => setReqPriority(e.target.value)}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  {['Critical', 'High', 'Medium', 'Low'].map(p => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Notes</label>
              <input
                type="text"
                value={reqDesc}
                onChange={e => setReqDesc(e.target.value)}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {/* ENGINE 8 CLINICAL INPUTS */}
            <div className="border-t border-slate-800 pt-4 space-y-3">

              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-purple-300">
                  Engine 8 - Clinical Information
                </h3>
              </div>

              <p className="text-xs text-slate-400">
                Optional clinical parameters for component recommendation research.
                Enter verified laboratory values where available.
              </p>

              <div>
                <label className="text-xs text-slate-400">
                  Diagnosis / Clinical Indication
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={e => setDiagnosis(e.target.value)}
                  placeholder="Enter clinical indication"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">
                    Haemoglobin (g/dL)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={haemoglobin}
                    onChange={e => setHaemoglobin(e.target.value)}
                    placeholder="e.g. 7.5"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">
                    Platelet Count (/µL)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={plateletCount}
                    onChange={e => setPlateletCount(e.target.value)}
                    placeholder="e.g. 45000"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">INR</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={inr}
                    onChange={e => setInr(e.target.value)}
                    placeholder="e.g. 1.5"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400">
                    Fibrinogen (mg/dL)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={fibrinogen}
                    onChange={e => setFibrinogen(e.target.value)}
                    placeholder="e.g. 180"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">
                  Additional Clinical Notes
                </label>
                <textarea
                  value={clinicalNotes}
                  onChange={e => setClinicalNotes(e.target.value)}
                  rows={2}
                  placeholder="Additional clinical information..."
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>

              <div className="flex gap-2 text-xs text-slate-400 bg-slate-950 p-3 rounded-lg">
                <Activity className="w-4 h-4 shrink-0 text-purple-400" />
                These inputs are sent to Engine 8 for indication matching.
                Any candidate output requires qualified clinician review.
              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-rose-600 hover:bg-rose-500 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Ranking...' : 'Broadcast & Rank Donors'}
            </button>

          </form>
        </div>

        {/* AI-RANKED DONORS */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl">

          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-400" />
              AI-Ranked Donors & Lifecycle
            </h2>

            {latestReq && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 font-semibold">
                {latestReq.blood_group} ({latestReq.units}u) - {latestReq.status}
              </span>
            )}
          </div>

          {latestMatches.length === 0 ? (
            <p className="text-center py-12 text-slate-500 text-sm border border-dashed border-slate-800 rounded-xl">
              Submit a request to run the AI Donor Ranking Engine.
            </p>
          ) : (
            <div className="space-y-3">
              {latestMatches.map(m => (
                <div
                  key={m.id}
                  className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{m.donor_name}</span>

                        <span className="text-xs px-2 py-0.5 rounded bg-rose-600/20 text-rose-400 font-bold">
                          {m.blood_group}
                        </span>

                        <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
                          AI Score: {m.ai_score}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {m.distance_km} km
                        </span>

                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {m.donor_phone}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase font-bold px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300">
                        {m.status}
                      </span>

                      {['accepted', 'standby', 'notified'].includes(m.status) && (
                        <button
                          onClick={() => approveDonor(m)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </div>

                  {['approved', 'travelling', 'arrived', 'screening'].includes(m.status) && (
                    <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
                      {['travelling', 'arrived', 'screening'].map(s => (
                        <button
                          key={s}
                          onClick={() => stepStatus(m, s)}
                          className={`text-xs px-2.5 py-1 rounded capitalize border cursor-pointer ${
                            m.status === s
                              ? 'bg-sky-600 border-sky-500'
                              : 'border-slate-700 text-slate-300'
                          }`}
                        >
                          {s}
                        </button>
                      ))}

                      <button
                        onClick={() => stepStatus(m, 'rejected', 'Low Hb')}
                        className="text-xs px-2.5 py-1 rounded bg-red-950 border border-red-700 text-red-300 cursor-pointer"
                      >
                        Fail Screening
                      </button>

                      <button
                        onClick={() => stepStatus(m, 'completed')}
                        className="text-xs px-3 py-1 rounded bg-emerald-600 font-bold cursor-pointer"
                      >
                        Complete Donation
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ENGINE 8 COMPONENT RECOMMENDATION RESULTS */}
      {(componentLoading || componentResult) && (
        <div className="bg-slate-900 border border-purple-500/30 p-5 rounded-2xl">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-5 h-5 text-purple-400" />
            <h2 className="font-bold text-purple-300">
              Engine 8 - Blood Component Recommendation
            </h2>

            {componentLoading && (
              <span className="text-xs text-slate-400 ml-auto">
                Analysing clinical indication...
              </span>
            )}
          </div>

          {componentLoading ? (
            <p className="text-sm text-slate-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Sending clinical information to the decision-support prototype.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-300 mb-3">
                {componentResult?.message}
              </p>

              {componentResult?.recommendations?.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-3">
                  {componentResult.recommendations.map((item, index) => (
                    <div
                      key={`${item.component}-${index}`}
                      className="bg-slate-950 border border-purple-500/20 p-4 rounded-xl"
                    >
                      <p className="font-bold text-purple-300">
                        {item.component}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">
                        {item.reason}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No component candidate was returned from the entered indication.
                </p>
              )}

              <div className="mt-4 bg-amber-950/30 border border-amber-700/40 rounded-lg p-3">
                <p className="text-xs text-amber-200">
                  Prototype decision support only. This is indication-based matching,
                  not a validated ML model or transfusion prescription. A qualified
                  clinician must review the complete patient context and applicable
                  transfusion guidelines before any decision.
                </p>
              </div>
            </>
          )}
        </div>
      )}

    </div>
  );
}

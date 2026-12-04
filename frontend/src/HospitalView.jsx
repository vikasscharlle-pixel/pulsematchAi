
import React from 'react';
import {
  MapPin,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Send,
  UserCheck
} from 'lucide-react';

export function HospitalView({
  requests, donors, getElig, radiusUsed, reqBlood, setReqBlood,
  reqUnits, setReqUnits, reqPriority, setReqPriority, reqDesc, setReqDesc,
  createEmergency, loading, latestReq, latestMatches, approveDonor, stepStatus
}) {

  // Live Emergency Severity Score (prototype heuristic)
  const priorityScores = {
    Critical: 88,
    High: 72,
    Medium: 52,
    Low: 32
  };

  const severityScore = Math.min(
    100,
    (priorityScores[reqPriority] || 32) + Math.min(reqUnits * 2, 10)
  );

  const severityLabel =
    severityScore >= 90 ? 'Critical' :
    severityScore >= 75 ? 'High' :
    severityScore >= 55 ? 'Medium' : 'Low';

  const severityColor =
    severityScore >= 90 ? 'text-rose-400' :
    severityScore >= 75 ? 'text-orange-400' :
    severityScore >= 55 ? 'text-amber-400' :
    'text-emerald-400';

  const severityBarColor =
    severityScore >= 90 ? 'bg-rose-500' :
    severityScore >= 75 ? 'bg-orange-500' :
    severityScore >= 55 ? 'bg-amber-500' :
    'bg-emerald-500';

  return (
    <div className="space-y-6">

      {/* Dashboard Statistics */}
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

{/* Blood Component Cards */}
<div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
  <h2 className="font-bold text-lg mb-3">Blood Component Availability</h2>

  <div className="grid md:grid-cols-2 gap-4">
    <div className="bg-slate-950 border border-rose-900/50 rounded-xl p-4">
      <p className="text-rose-400 font-bold text-lg">PRBC</p>
      <p className="text-sm text-slate-300 mt-1">Packed Red Blood Cells</p>
    </div>

    <div className="bg-slate-950 border border-amber-900/50 rounded-xl p-4">
      <p className="text-amber-400 font-bold text-lg">Platelets</p>
      <p className="text-sm text-slate-300 mt-1">Platelet Concentrate</p>
    </div>
  </div>
</div>
      <div className="grid lg:grid-cols-3 gap-6">

        {/* Emergency Request Form */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">

          <h2 className="font-bold flex items-center gap-2 mb-4 text-rose-400">
            <AlertTriangle className="w-5 h-5" />
            Raise Emergency Request
          </h2>

          <form onSubmit={createEmergency} className="space-y-3">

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

            {/* Live Emergency Severity Score */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">

              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  Live Emergency Severity Score
                </span>

                <span className={`text-xs font-bold uppercase ${severityColor}`}>
                  {severityLabel}
                </span>
              </div>

              <div className="flex items-end gap-2">
                <span className={`text-3xl font-black ${severityColor}`}>
                  {severityScore}
                </span>
                <span className="text-sm text-slate-500 mb-1">/100</span>
              </div>

              <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${severityBarColor}`}
                  style={{ width: `${severityScore}%` }}
                />
              </div>

              <p className="text-[10px] text-slate-500">
                Prototype operational urgency indicator based on selected
                priority and requested units. Not a clinical diagnosis.
              </p>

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

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-rose-600 hover:bg-rose-500 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Ranking...' : 'Broadcast & Rank Donors'}
            </button>

          </form>
        </div>

        {/* AI Ranked Donors */}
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

{/* XAI - Why this donor was selected */}
<div className="bg-indigo-950/30 border border-indigo-800/50 rounded-xl p-3 mb-3">
  <p className="text-xs font-bold text-indigo-300 mb-2">
    WHY THIS DONOR WAS RANKED
  </p>

  <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-300">
    <p>✓ Blood Group: {m.blood_group === latestReq?.blood_group ? 'Exact match' : 'Compatible match'}</p>
    <p>✓ Eligibility: Passed eligibility filter</p>
    <p>✓ Distance: {Number(m.distance_km).toFixed(2)} km</p>
    <p>✓ AI Ranking: Considers distance, blood group, response history and donation history</p>
  </div>

  <p className="text-[10px] text-slate-500 mt-2">
    Explanations are based on the current donor-ranking algorithm.
  </p>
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
    </div>
  );
}
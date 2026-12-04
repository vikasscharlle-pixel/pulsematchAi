
import React, { useState, useEffect } from 'react';
import { Droplets, ShieldCheck, Plus, Minus, Brain, AlertTriangle, CheckCircle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export function BloodBankView({
  inventory = [],
  changeStock,
  forecast = [],
  notify,
  rareBloodResults = [],
  rareBloodLoading = false
}) {
  const [liveRareResults, setLiveRareResults] = useState([]);
  const [liveRareLoading, setLiveRareLoading] = useState(false);

  useEffect(() => {
    if (!inventory || inventory.length === 0) return;
    setLiveRareLoading(true);
    fetch('http://127.0.0', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inventory, requests: [] }),
    })
      .then(r => r.json())
      .then(d => setLiveRareResults(d.results || []))
      .catch(() => {})
      .finally(() => setLiveRareLoading(false));
  }, [inventory]);

  const activeRareResults = rareBloodResults.length > 0 ? rareBloodResults : liveRareResults;
  const activeRareLoading = rareBloodLoading || liveRareLoading;
  return (
    <div className="space-y-6">

      {/* Blood Bank Inventory */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <h2 className="font-bold mb-4 flex items-center gap-2">
          <Droplets className="w-5 h-5 text-rose-500" />
          Rotary TTK Blood Bank Inventory
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {inventory.map(item => (
            <div
              key={item.id}
              className={`p-3 rounded-xl border text-center ${
                item.units < 15
                  ? 'bg-rose-950/40 border-rose-500/60'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <span className="text-lg font-black">
                {item.blood_group}
              </span>

              <p className="text-2xl font-bold my-1 text-sky-400">
                {item.units}
              </p>

              <p className="text-[10px] uppercase mb-2 font-bold text-rose-400">
                {item.units < 15 ? 'Critical' : 'Healthy'}
              </p>

              <div className="flex justify-center gap-1.5">
                <button
                  onClick={() => changeStock(item.id, item.units, -1)}
                  className="p-1 bg-slate-800 rounded cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => changeStock(item.id, item.units, 1)}
                  className="p-1 bg-slate-800 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Shortage Forecast */}
      <div className="grid lg:grid-cols-2 gap-6">

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <h3 className="font-bold mb-3">
            AI 7-Day Shortage Forecast (Random Forest)
          </h3>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecast || []}>
                <XAxis
                  dataKey="blood_group"
                  stroke="#94a3b8"
                  fontSize={12}
                />

                <YAxis stroke="#94a3b8" fontSize={12} />

                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155'
                  }}
                />

                <Legend />

                <Bar
                  dataKey="current_stock"
                  name="Current Stock"
                  fill="#38bdf8"
                />

                <Bar
                  dataKey="seven_day_total_demand"
                  name="7-Day AI Predicted Demand"
                  fill="#f43f5e"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Shortage Risk Alerts */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2.5">
          <h3 className="font-bold mb-2">
            Shortage Risk Alerts
          </h3>

          {(forecast || [])
            .filter(s => s.risk_level !== 'Low')
            .map(s => (
              <div
                key={s.blood_group}
                className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-bold">
                    {s.blood_group}
                  </span>

                  <p className="text-xs text-slate-400 mt-1">
                    Stock: {s.current_stock}u /
                    {' '}7-Day Need: {s.seven_day_total_demand}u
                  </p>

                  <p className="text-xs text-rose-400 mt-1 font-semibold">
                    Deficit: {s.seven_day_deficit}u
                    {' '}| Risk: {s.risk_level}
                  </p>
                </div>

                <button
                  onClick={() =>
                    notify(`Invited eligible ${s.blood_group} donors!`)
                  }
                  className="bg-indigo-600 text-xs px-2.5 py-1 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
                >
                  Invite Donors
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* ENGINE 7: RARE BLOOD GROUP ANOMALY DETECTION */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-5">

        <div className="flex items-center gap-3">
          <div className="bg-purple-500/10 p-3 rounded-xl">
            <Brain className="w-6 h-6 text-purple-400" />
          </div>

          <div>
            <h3 className="font-bold text-lg">
              Rare Blood Group Intelligence
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              Engine 7 Â· Isolation Forest Â· Anomaly Detection
            </p>
          </div>
        </div>

        {activeRareLoading ? (
          <div className="py-8 text-center text-slate-400">
            Analysing blood-group patterns...
          </div>
        ) : activeRareResults.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            <Brain className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No anomaly results available.
            <p className="text-xs mt-1">
              Check that the AI backend is running.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {activeRareResults.map(item => {
                const isAnomaly =
                  item.detection === 'Anomaly detected';

                return (
                  <div
                    key={item.blood_group}
                    className={`rounded-xl border p-4 ${
                      isAnomaly
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl font-black">
                        {item.blood_group}
                      </span>

                      {isAnomaly ? (
                        <AlertTriangle className="w-5 h-5 text-rose-400" />
                      ) : (
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                      )}
                    </div>

                    <p className={`text-xs font-bold mt-2 ${
                      isAnomaly
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}>
                      {isAnomaly
                        ? 'Anomaly Detected'
                        : 'Within Baseline'}
                    </p>

                    <div className="mt-3 space-y-1">
                      <p className="text-xs text-slate-400">
                        Requests:
                        <span className="text-white ml-1 font-semibold">
                          {item.request_count}
                        </span>
                      </p>

                      <p className="text-xs text-slate-400">
                        Units Requested:
                        <span className="text-white ml-1 font-semibold">
                          {item.units_requested}
                        </span>
                      </p>

                      <p className="text-xs text-slate-400">
                        Current Stock:
                        <span className="text-white ml-1 font-semibold">
                          {item.current_stock}
                        </span>
                      </p>

                      <p className="text-xs text-slate-400">
                        Anomaly Score:
                        <span className="text-white ml-1 font-semibold">
                          {item.anomaly_score}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <p className="text-xs text-slate-300">
                <span className="font-bold text-purple-400">
                  How it works:
                </span>{' '}
                Isolation Forest analyses request volume, units requested,
                current stock and demand-to-stock ratio to identify unusual
                blood-group patterns.
              </p>
            </div>
          </>
        )}

        <p className="text-[10px] text-slate-500">
          Experimental ML prototype using a synthetic training baseline
          and live request/inventory aggregates. Anomaly detection is not
          a confirmed clinical shortage prediction.
        </p>
      </div>

    </div>
  );
}

export function AdminView({ profiles, verifyOrg }) {
  return (
    <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
      <h2 className="font-bold flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-emerald-400" />
        Verification Queue
      </h2>

      {profiles
        .filter(p => p.role === 'hospital' || p.role === 'blood_bank')
        .map(org => (
          <div
            key={org.id}
            className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between gap-4"
          >
            <div>
              <h3 className="font-bold">{org.name}</h3>

              <p className="text-xs text-slate-400">
                {org.role.toUpperCase()} - Reg: {org.reg_number}
              </p>
            </div>

            <button
              onClick={() => verifyOrg(org.id, !org.is_verified)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer ${
                org.is_verified
                  ? 'bg-slate-800'
                  : 'bg-emerald-600'
              }`}
            >
              {org.is_verified ? 'Verified (Revoke)' : 'Approve'}
            </button>
          </div>
        ))}
    </div>
  );
}


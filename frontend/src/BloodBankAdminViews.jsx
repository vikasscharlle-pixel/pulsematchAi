
import React from 'react';
import { Droplets, ShieldCheck, Plus, Minus } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export function BloodBankView({ inventory, changeStock, forecast, notify }) {
  const riskAlerts = (forecast || []).filter(
    s => s.risk_level === 'Critical' || s.risk_level === 'Warning'
  );

  return (
    <div className="space-y-6">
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
              <span className="text-lg font-black">{item.blood_group}</span>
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

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <h3 className="font-bold mb-3">
            AI 7-Day Shortage Forecast (Random Forest)
          </h3>

          {forecast && forecast.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecast}>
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
                    dataKey="current_units"
                    name="Current Stock"
                    fill="#38bdf8"
                  />
                  <Bar
                    dataKey="predicted_7d_demand"
                    name="Predicted 7-Day Demand"
                    fill="#f43f5e"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-10 text-center">
              Waiting for AI forecast data...
            </p>
          )}
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2.5">
          <h3 className="font-bold mb-2">Shortage Risk Alerts</h3>

          {riskAlerts.length > 0 ? (
            riskAlerts.map(s => (
              <div
                key={s.blood_group}
                className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold">{s.blood_group}</span>
                  <span className="text-xs text-slate-400 ml-2">
                    Stock: {s.current_units}u / Need: {s.predicted_7d_demand}u
                  </span>
                  <p
                    className={`text-xs font-bold mt-1 ${
                      s.risk_level === 'Critical'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {s.risk_level} Risk
                  </p>
                </div>

                <button
                  onClick={() =>
                    notify(`Invited eligible ${s.blood_group} donors!`)
                  }
                  className="bg-indigo-600 text-xs px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                >
                  Invite Donors
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400 py-4">
              {forecast && forecast.length > 0
                ? 'No shortage risks detected.'
                : 'Waiting for AI forecast data...'}
            </p>
          )}
        </div>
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
                org.is_verified ? 'bg-slate-800' : 'bg-emerald-600'
              }`}
            >
              {org.is_verified ? 'Verified (Revoke)' : 'Approve'}
            </button>
          </div>
        ))}
    </div>
  );
}

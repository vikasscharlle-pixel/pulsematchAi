import React, { useState, useEffect } from 'react';
import { Droplets, ShieldCheck, Plus, Minus, Sparkles, MapPin, Activity, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const AI_API = 'http://127.0.0.1:8000';

export function BloodBankView({ inventory, changeStock, forecast, notify }) {
  const [communityData, setCommunityData] = useState({ regional_alerts: [], recommended_camps: [] });

  useEffect(() => {
    fetch(`${AI_API}/community-health`)
      .then(res => res.json())
      .then(data => { if (data?.regional_alerts) setCommunityData(data); })
      .catch(() => {});
  }, []);

  const chartData = (forecast || []).map(f => ({
    ...f,
    current_stock: f.current_stock ?? f.current_units ?? 0,
    seven_day_total_demand: f.seven_day_total_demand ?? f.predicted_7d_demand ?? 0,
    seven_day_deficit: f.seven_day_deficit ?? f.shortage_units ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <h2 className="font-bold mb-4 flex items-center gap-2">
          <Droplets className="w-5 h-5 text-rose-500" />
          Rotary TTK Blood Bank Inventory (8-Group Live Stock)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {inventory.map(item => (
            <div key={item.id} className={`p-3 rounded-xl border text-center ${item.units < 15 ? 'bg-rose-950/40 border-rose-500/60' : 'bg-slate-950 border-slate-800'}`}>
              <span className="text-lg font-black">{item.blood_group}</span>
              <p className="text-2xl font-bold my-1 text-sky-400">{item.units}</p>
              <p className={`text-[10px] uppercase mb-2 font-bold ${item.units < 15 ? 'text-rose-400' : 'text-emerald-400'}`}>{item.units < 15 ? 'Critical' : 'Healthy'}</p>
              <div className="flex justify-center gap-1.5">
                <button onClick={() => changeStock(item.id, item.units, -1)} className="p-1 bg-slate-800 rounded cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                <button onClick={() => changeStock(item.id, item.units, 1)} className="p-1 bg-slate-800 rounded cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <h3 className="font-bold flex items-center gap-2 mb-3"><Sparkles className="w-4 h-4 text-sky-400" />Engine 1: 7-Day Shortage Forecast (Random Forest)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="blood_group" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Legend />
                <Bar dataKey="current_stock" name="Current Stock (u)" fill="#38bdf8" />
                <Bar dataKey="seven_day_total_demand" name="7-Day AI Predicted Demand (u)" fill="#f43f5e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2.5 max-h-[340px] overflow-y-auto">
          <h3 className="font-bold flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4 text-rose-400" />Engine 9: Explainable AI (XAI) Shortage Alerts</h3>
          {chartData.filter(s => s.risk_level !== 'Low' && s.risk_level !== 'Normal').map(s => (
            <div key={s.blood_group} className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{s.blood_group}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">Deficit: {s.seven_day_deficit}u ({s.risk_level})</span>
                </div>
                <p className="text-xs text-slate-400">Stock: {s.current_stock}u / 7-Day Demand: {s.seven_day_total_demand}u</p>
                {s.xai_reasons?.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1">
                    {s.xai_reasons.map((reason, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300">XAI: {reason}</span>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => notify(`Invited eligible ${s.blood_group} donors & triggered camp alert!`)} className="bg-indigo-600 text-xs px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap">Invite Donors</button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-amber-400"><Activity className="w-4 h-4" />Engine 10: Community Health & Outbreak Intelligence</h3>
          {communityData.regional_alerts.map((alert, i) => (
            <div key={i} className="bg-slate-950 border border-amber-500/30 p-3.5 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white">{alert.region}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">{alert.signal}</span>
              </div>
              <p className="text-xs text-slate-400">{alert.action}</p>
            </div>
          ))}
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
          <h3 className="font-bold flex items-center gap-2 text-emerald-400"><MapPin className="w-4 h-4" />Engine 5: AI Blood Camp Location Optimizer (K-Means)</h3>
          {communityData.recommended_camps.map((camp, i) => (
            <div key={i} className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-white">{camp.location}</p>
                <p className="text-xs text-emerald-400 font-semibold mt-0.5">Expected Turnout: {camp.expected_donors}+ donors</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Target Groups: {camp.target_groups.join(', ')}</p>
              </div>
              <button onClick={() => notify(`Scheduled AI-recommended blood drive at ${camp.location}!`)} className="bg-emerald-600 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap">Launch Drive</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminView({ profiles, verifyOrg }) {
  return (
    <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
      <h2 className="font-bold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-400" />Verification Queue & Regional Governance</h2>
      {profiles.filter(p => p.role === 'hospital' || p.role === 'blood_bank').map(org => (
        <div key={org.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between gap-4">
          <div>
            <h3 className="font-bold">{org.name}</h3>
            <p className="text-xs text-slate-400">{org.role.toUpperCase()} - Reg: {org.reg_number}</p>
          </div>
          <button onClick={() => verifyOrg(org.id, !org.is_verified)} className={`text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer ${org.is_verified ? 'bg-slate-800' : 'bg-emerald-600'}`}>
            {org.is_verified ? 'Verified (Revoke)' : 'Approve'}
          </button>
        </div>
      ))}
    </div>
  );
}

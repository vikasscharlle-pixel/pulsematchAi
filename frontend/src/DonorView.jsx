import React from 'react';
import { Clock, Award } from 'lucide-react';

export function DonorView({
  activeDonor, matches, getElig, extDate, setExtDate,
  extType, setExtType, extLoc, setExtLoc, saveExternal, donorReply
}) {
  const el = getElig(activeDonor.last_donation_date);
  const [sleepHours, setSleepHours] = React.useState(8);
const [hasFever, setHasFever] = React.useState('No');
const [hemoglobin, setHemoglobin] = React.useState('');

const fitnessChecks = [
  { label: 'Sleep check', passed: Number(sleepHours) >= 6 },
  { label: 'Fever check', passed: hasFever === 'No' },
  { label: 'Hb value entered', passed: hemoglobin !== '' && Number(hemoglobin) > 0 }
];

const fitnessReady = fitnessChecks.every(check => check.passed);
  return (
    <div className="space-y-6">
      {matches.some(m => m.donor_id === activeDonor.id && m.status === 'completed') && (
        <div className="bg-gradient-to-r from-rose-900/60 to-emerald-900/60 border border-rose-500/40 p-5 rounded-2xl flex items-center gap-4">
          <Award className="w-10 h-10 text-rose-400 shrink-0" />
          <div>
            <h3 className="font-bold text-lg">Dear Life Saver</h3>
            <p className="text-sm text-slate-200">Congratulations and thank you for your social service. Your blood donation has successfully helped a patient in need. Thank you for being a hero - PulseMatch AI.</p>
          </div>
        </div>

)}
{/* Pre-Donation Fitness Check */}
<div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
  <h2 className="text-lg font-bold text-emerald-400">
    Pre-Donation Fitness Check
  </h2>

  <p className="text-xs text-slate-400">
    Complete these self-assessment checks before visiting the blood bank.
  </p>

  <div className="grid md:grid-cols-3 gap-4">
    <div>
      <label className="text-sm text-slate-300">Sleep Hours</label>
      <input type="number" min="0" max="24" value={sleepHours}
        onChange={e => setSleepHours(e.target.value)}
        className="w-full mt-2 bg-slate-950 border border-slate-700 rounded-lg p-3" />
    </div>

    <div>
      <label className="text-sm text-slate-300">Fever?</label>
      <select value={hasFever} onChange={e => setHasFever(e.target.value)}
        className="w-full mt-2 bg-slate-950 border border-slate-700 rounded-lg p-3">
        <option>No</option>
        <option>Yes</option>
      </select>
    </div>

    <div>
      <label className="text-sm text-slate-300">Hemoglobin (g/dL)</label>
      <input type="number" min="0" step="0.1" value={hemoglobin}
        onChange={e => setHemoglobin(e.target.value)}
        placeholder="Enter Hb"
        className="w-full mt-2 bg-slate-950 border border-slate-700 rounded-lg p-3" />
    </div>
  </div>

  <div className="bg-slate-950 rounded-xl p-4">
    <h3 className="font-bold mb-3">Fitness Assessment</h3>

    {fitnessChecks.map(check => (
      <p key={check.label} className="text-sm mb-2">
        <span className={check.passed ? 'text-emerald-400' : 'text-amber-400'}>
          {check.passed ? '✓' : '○'}
        </span>
        {' '}{check.label}
      </p>
    ))}

    <p className={`font-bold mt-3 ${fitnessReady ? 'text-emerald-400' : 'text-amber-400'}`}>
      {fitnessReady ? 'Self-check completed' : 'Some checks need attention'}
    </p>

    <p className="text-xs text-slate-500 mt-2">
      This is not medical clearance. A qualified healthcare professional
      must determine donation eligibility.
    </p>
  </div>
</div>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">{activeDonor.name}</h2>
              <p className="text-xs text-slate-400">{activeDonor.address}</p>
            </div>
            <span className="text-xl font-black bg-rose-600 px-3 py-1.5 rounded-xl">{activeDonor.blood_group}</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">90-Day Eligibility</span>
              <span className={el.ok ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>{el.ok ? 'Eligible Now' : `${el.left} Days Left`}</span>
            </div>
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div className={`h-full ${el.ok ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${(el.days / 90) * 100}%` }} />
            </div>
            <p className="text-xs text-slate-500 mt-2">Day {el.days}/90 - Total Donations: {activeDonor.total_donations || 0}</p>
          </div>
          <form onSubmit={saveExternal} className="pt-2 border-t border-slate-800 space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-400">Record External Donation</h3>
            <input type="date" required value={extDate} onChange={e => setExtDate(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={extType} onChange={e => setExtType(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs">
                {['Blood Camp', 'Hospital', 'Family', 'Friend', 'Other'].map(t => <option key={t}>{t}</option>)}
              </select>
              <input type="text" value={extLoc} onChange={e => setExtLoc(e.target.value)} placeholder="Location" className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs" />
            </div>
            <button type="submit" className="w-full bg-slate-800 hover:bg-slate-700 text-xs font-semibold py-2 rounded-lg cursor-pointer">Save & Recalculate</button>
          </form>
        </div>

        <div className="md:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <h2 className="font-bold mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-rose-500" /> Emergency Alerts</h2>
          <div className="space-y-3">
            {matches.filter(m => m.donor_id === activeDonor.id).map(m => (
              <div key={m.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-rose-400 uppercase">{m.distance_km} km away</span>
                  <h3 className="font-bold mt-0.5">Manipal Hospital needs {m.blood_group}</h3>
                  <p className="text-xs text-slate-400 mt-1">Status: <strong className="text-sky-400 uppercase">{m.status}</strong></p>
                </div>
                {m.status === 'notified' && (
                  <div className="flex gap-2">
                    <button onClick={() => donorReply(m.id, 'accepted')} className="bg-emerald-600 text-xs font-bold px-4 py-2 rounded-lg cursor-pointer">Accept</button>
                    <button onClick={() => donorReply(m.id, 'rejected')} className="bg-slate-800 text-xs px-3 py-2 rounded-lg cursor-pointer">Decline</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
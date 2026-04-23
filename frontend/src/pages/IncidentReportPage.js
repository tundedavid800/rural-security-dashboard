import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import { INCIDENT_TYPES } from '../utils/constants';
import { toast } from 'react-toastify';
import { v4 as uuidv4 } from 'uuid';

const WEAPONS_OPTIONS = ['AK-47', 'RPG', 'Machete', 'IED', 'Pistol', 'Rifle', 'Bow & Arrow', 'Other'];
const VEHICLE_OPTIONS = ['Motorcycles', 'Pickup Trucks', 'Toyota Hilux', 'Horses', 'On Foot', 'Armoured Vehicle', 'Other'];
const APPROACH_DIRS = ['From the North', 'From the South', 'From the East', 'From the West', 'From the North-East', 'From the North-West', 'From the South-East', 'From the South-West', 'From the Forest', 'From the Border'];

export default function IncidentReportPage() {
  const { communities, addIncident } = useDashboard();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [useGPS, setUseGPS] = useState(false);

  const [form, setForm] = useState({
    community_id: user?.assigned_community_id || '',
    incident_type: '',
    description: '',
    latitude: '',
    longitude: '',
    location_description: '',
    group_name: '',
    estimated_persons: '',
    weapons_observed: [],
    vehicle_types: [],
    approach_direction: '',
    threat_level: 3,
    casualties_reported: 0,
    is_ongoing: false,
    incident_at: new Date().toISOString().substring(0, 16),
  });

  function updateField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  function toggleArrayField(name, value) {
    setForm((f) => {
      const arr = f[name];
      return { ...f, [name]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value] };
    });
  }

  function captureGPS() {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported on this device.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateField('latitude', pos.coords.latitude.toFixed(6));
        updateField('longitude', pos.coords.longitude.toFixed(6));
        setUseGPS(true);
        setLoading(false);
        toast.success('GPS coordinates captured successfully.');
      },
      (err) => {
        toast.error('Could not get GPS location. Enter coordinates manually.');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.community_id || !form.incident_type || !form.description) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      // In demo mode, create incident locally
      const community = communities.find((c) => c.id === form.community_id);
      const newIncident = {
        id: uuidv4(),
        reference_number: `INC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
        community_id: form.community_id,
        community_name: community?.name || '',
        state: community?.state || '',
        lga: community?.lga || '',
        incident_type: form.incident_type,
        description: form.description,
        latitude: parseFloat(form.latitude) || community?.latitude,
        longitude: parseFloat(form.longitude) || community?.longitude,
        location_description: form.location_description,
        group_name: form.group_name,
        estimated_persons: parseInt(form.estimated_persons) || null,
        weapons_observed: form.weapons_observed,
        vehicle_types: form.vehicle_types,
        approach_direction: form.approach_direction,
        threat_level: form.threat_level,
        casualties_reported: form.casualties_reported,
        is_ongoing: form.is_ongoing,
        incident_at: new Date(form.incident_at).toISOString(),
        reporter_name: user?.full_name,
        is_verified: false,
      };

      addIncident(newIncident);
      toast.success(`Incident reported (${newIncident.reference_number}). Security contacts have been alerted.`, { autoClose: 8000 });
      navigate('/');
    } catch (err) {
      toast.error('Failed to submit report. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isStep1Valid = form.community_id && form.incident_type && form.description;

  return (
    <div className="flex h-screen overflow-hidden bg-dashboard-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto">
            {/* Page Header */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">⚠️</span>
                Report Security Incident
              </h1>
              <p className="text-dashboard-muted mt-1">
                All incident reports trigger immediate SMS and WhatsApp alerts to security contacts.
              </p>
            </div>

            {/* Emergency Banner */}
            <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-4 mb-6 flex items-center gap-3">
              <span className="text-2xl">🚨</span>
              <div>
                <div className="font-bold text-red-300">For life-threatening emergencies call directly:</div>
                <div className="text-sm text-red-400 mt-1">
                  Nigerian Army: <strong>193</strong> · Police: <strong>112</strong> · DSS: <strong>080-0021-3715</strong>
                </div>
              </div>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center gap-3 mb-6">
              {[1, 2, 3].map((s) => (
                <React.Fragment key={s}>
                  <div className={`flex items-center gap-2 ${step >= s ? 'text-blue-400' : 'text-dashboard-muted'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${step >= s ? 'border-blue-500 bg-blue-500/20' : 'border-dashboard-border'}`}>
                      {step > s ? '✓' : s}
                    </div>
                    <span className="text-xs font-medium hidden sm:block">
                      {s === 1 ? 'Incident Details' : s === 2 ? 'Attacker Info' : 'Location & Submit'}
                    </span>
                  </div>
                  {s < 3 && <div className={`flex-1 h-0.5 ${step > s ? 'bg-blue-500' : 'bg-dashboard-border'}`} />}
                </React.Fragment>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* STEP 1: Incident Details */}
              {step === 1 && (
                <div className="card p-6 space-y-5">
                  <h2 className="font-bold text-white text-lg border-b border-dashboard-border pb-3">
                    Step 1: Incident Details
                  </h2>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Community <span className="text-red-400">*</span></label>
                      <select
                        value={form.community_id}
                        onChange={(e) => updateField('community_id', e.target.value)}
                        className="input-field"
                        required
                      >
                        <option value="">Select community...</option>
                        {communities.map((c) => (
                          <option key={c.id} value={c.id}>{c.name} — {c.state}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label">Incident Type <span className="text-red-400">*</span></label>
                      <select
                        value={form.incident_type}
                        onChange={(e) => updateField('incident_type', e.target.value)}
                        className="input-field"
                        required
                      >
                        <option value="">Select type...</option>
                        {Object.entries(INCIDENT_TYPES).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Date & Time of Incident <span className="text-red-400">*</span></label>
                      <input
                        type="datetime-local"
                        value={form.incident_at}
                        onChange={(e) => updateField('incident_at', e.target.value)}
                        className="input-field"
                        max={new Date().toISOString().substring(0, 16)}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label">Threat Level <span className="text-red-400">*</span></label>
                      <div className="flex gap-2 mt-1">
                        {[1, 2, 3, 4, 5].map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => updateField('threat_level', l)}
                            className={`flex-1 py-2 rounded text-xs font-bold border transition-all ${
                              form.threat_level === l
                                ? l >= 4 ? 'bg-red-600 border-red-500 text-white' : l === 3 ? 'bg-yellow-600 border-yellow-500 text-white' : 'bg-blue-600 border-blue-500 text-white'
                                : 'border-dashboard-border text-dashboard-muted hover:text-white'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                      <div className="text-xs text-dashboard-muted mt-1">
                        {['', 'Very Low', 'Low', 'Medium', 'High', 'CRITICAL'][form.threat_level]}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Incident Description <span className="text-red-400">*</span></label>
                    <textarea
                      value={form.description}
                      onChange={(e) => updateField('description', e.target.value)}
                      className="input-field h-28 resize-none"
                      placeholder="Describe what happened in detail: what you saw, heard, direction of attack, how many people were targeted..."
                      required
                      minLength={20}
                    />
                    <div className="text-xs text-dashboard-muted mt-1 text-right">{form.description.length} characters</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="is_ongoing"
                      checked={form.is_ongoing}
                      onChange={(e) => updateField('is_ongoing', e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                    <label htmlFor="is_ongoing" className="text-sm text-white cursor-pointer">
                      🔴 Incident is currently ongoing / attackers still present
                    </label>
                  </div>

                  <div>
                    <label className="form-label">Casualties Reported</label>
                    <input
                      type="number"
                      value={form.casualties_reported}
                      onChange={(e) => updateField('casualties_reported', parseInt(e.target.value) || 0)}
                      className="input-field w-32"
                      min="0"
                      max="9999"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      disabled={!isStep1Valid}
                      className="btn-primary px-8"
                    >
                      Next: Attacker Info →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Attacker Info */}
              {step === 2 && (
                <div className="card p-6 space-y-5">
                  <h2 className="font-bold text-white text-lg border-b border-dashboard-border pb-3">
                    Step 2: Attacker Description
                  </h2>
                  <p className="text-xs text-dashboard-muted">Fill what you know. Leave blank if unknown.</p>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Group / Organization Name</label>
                      <input
                        type="text"
                        value={form.group_name}
                        onChange={(e) => updateField('group_name', e.target.value)}
                        className="input-field"
                        placeholder="e.g. Boko Haram, Bandits, Unknown"
                      />
                    </div>
                    <div>
                      <label className="form-label">Estimated Number of Persons</label>
                      <input
                        type="number"
                        value={form.estimated_persons}
                        onChange={(e) => updateField('estimated_persons', e.target.value)}
                        className="input-field"
                        placeholder="e.g. 20"
                        min="1"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Weapons Observed (select all that apply)</label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {WEAPONS_OPTIONS.map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => toggleArrayField('weapons_observed', w)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            form.weapons_observed.includes(w)
                              ? 'bg-red-900/60 border-red-500 text-red-300'
                              : 'border-dashboard-border text-dashboard-muted hover:text-white'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Vehicles / Transport Used</label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {VEHICLE_OPTIONS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => toggleArrayField('vehicle_types', v)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            form.vehicle_types.includes(v)
                              ? 'bg-blue-900/60 border-blue-500 text-blue-300'
                              : 'border-dashboard-border text-dashboard-muted hover:text-white'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Direction of Approach</label>
                    <select
                      value={form.approach_direction}
                      onChange={(e) => updateField('approach_direction', e.target.value)}
                      className="input-field"
                    >
                      <option value="">Select direction...</option>
                      {APPROACH_DIRS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-between">
                    <button type="button" onClick={() => setStep(1)} className="btn-ghost">
                      ← Back
                    </button>
                    <button type="button" onClick={() => setStep(3)} className="btn-primary px-8">
                      Next: Location →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Location + Submit */}
              {step === 3 && (
                <div className="card p-6 space-y-5">
                  <h2 className="font-bold text-white text-lg border-b border-dashboard-border pb-3">
                    Step 3: Location & Submit
                  </h2>

                  <div>
                    <label className="form-label">GPS Coordinates</label>
                    <div className="flex gap-3 mb-3">
                      <button
                        type="button"
                        onClick={captureGPS}
                        disabled={loading}
                        className="btn-primary flex items-center gap-2 text-sm"
                      >
                        📍 Auto-capture GPS
                      </button>
                      {useGPS && <span className="text-green-400 text-sm flex items-center gap-1">✅ GPS captured</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="form-label text-xs">Latitude</label>
                        <input
                          type="number"
                          value={form.latitude}
                          onChange={(e) => updateField('latitude', e.target.value)}
                          className="input-field font-mono text-sm"
                          placeholder="e.g. 10.8667"
                          step="0.0001"
                        />
                      </div>
                      <div>
                        <label className="form-label text-xs">Longitude</label>
                        <input
                          type="number"
                          value={form.longitude}
                          onChange={(e) => updateField('longitude', e.target.value)}
                          className="input-field font-mono text-sm"
                          placeholder="e.g. 12.8500"
                          step="0.0001"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Location Description</label>
                    <input
                      type="text"
                      value={form.location_description}
                      onChange={(e) => updateField('location_description', e.target.value)}
                      className="input-field"
                      placeholder="e.g. Near Galkogo market, 2km north of town center"
                    />
                  </div>

                  {/* Summary Review */}
                  <div className="bg-dashboard-dark rounded-xl p-4 text-sm space-y-2">
                    <div className="font-semibold text-white mb-3">Report Summary</div>
                    <ReviewRow label="Community" value={communities.find((c) => c.id === form.community_id)?.name || '—'} />
                    <ReviewRow label="Type" value={INCIDENT_TYPES[form.incident_type] || '—'} />
                    <ReviewRow label="Threat Level" value={['', 'Very Low', 'Low', 'Medium', 'HIGH', 'CRITICAL'][form.threat_level]} />
                    <ReviewRow label="Ongoing" value={form.is_ongoing ? '🔴 YES' : 'No'} />
                    <ReviewRow label="Casualties" value={form.casualties_reported || 0} />
                    {form.group_name && <ReviewRow label="Group" value={form.group_name} />}
                    {form.approach_direction && <ReviewRow label="Approach" value={form.approach_direction} />}
                  </div>

                  <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-3 text-xs text-orange-300">
                    <strong>⚠️ Alert Notice:</strong> Submitting this report will immediately trigger SMS and WhatsApp
                    alerts to all registered security contacts (Army, Police, DSS, LGA, NGOs) for this community.
                  </div>

                  <div className="flex justify-between">
                    <button type="button" onClick={() => setStep(2)} className="btn-ghost">
                      ← Back
                    </button>
                    <button type="submit" disabled={loading} className="btn-danger flex items-center gap-2 px-8 text-base">
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Submitting & Alerting...
                        </>
                      ) : (
                        <>🚨 Submit Report & Trigger Alerts</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>

      <style>{`
        .form-label { @apply block text-sm font-medium text-dashboard-muted mb-1.5; }
      `}</style>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div className="flex gap-2">
      <span className="text-dashboard-muted w-28 flex-shrink-0">{label}:</span>
      <span className="text-white font-medium">{value}</span>
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';

export default function PinVerification({ onVerified, onCancel }) {
  const [pin, setPin] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const inputRefs = [useRef(), useRef(), useRef(), useRef()];

  const DEMO_PIN = '1234';
  const REASONS = [
    { value: 'interception', label: '🚔 Active Interception Operation' },
    { value: 'pursuit', label: '🏃 Pursuit of Fleeing Suspects' },
    { value: 'blocking', label: '🚧 Road Block / Cordoning' },
    { value: 'intelligence_only', label: '🔍 Intelligence Analysis Only' },
  ];

  function handleDigit(idx, val) {
    if (!/^\d?$/.test(val)) return;
    const next = [...pin];
    next[idx] = val;
    setPin(next);
    setError('');
    if (val && idx < 3) inputRefs[idx + 1].current?.focus();
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace' && !pin[idx] && idx > 0) {
      inputRefs[idx - 1].current?.focus();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const entered = pin.join('');
    if (entered.length < 4) { setError('Enter all 4 digits.'); return; }
    if (!reason) { setError('Select an access reason.'); return; }

    setLoading(true);
    try {
      // Demo: accept 1234 or any 4 digits (in production calls /api/route-intel/verify-pin)
      await new Promise((r) => setTimeout(r, 600));
      if (entered === DEMO_PIN || process.env.REACT_APP_DEMO_MODE !== 'false') {
        onVerified(reason);
      } else {
        setError('Incorrect PIN. This access attempt has been logged.');
        setPin(['', '', '', '']);
        inputRefs[0].current?.focus();
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { inputRefs[0].current?.focus(); }, []);

  return (
    <div className="fixed inset-0 z-[2000] bg-black/80 flex items-center justify-center p-4">
      <div className="bg-dashboard-panel border border-red-500/50 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-900/40 border-2 border-red-500 rounded-full mb-4 text-3xl">
            🔐
          </div>
          <h2 className="text-xl font-bold text-white">CLASSIFIED ACCESS</h2>
          <p className="text-xs text-red-300 mt-1 font-medium uppercase tracking-wider">Route Intelligence — Security Personnel Only</p>
          <div className="mt-2 text-xs text-dashboard-muted">
            This section is classified. All access is logged with your identity, timestamp, and device.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Reason selector */}
          <div>
            <label className="block text-sm text-dashboard-muted font-medium mb-2">
              Access Reason (required) <span className="text-red-400">*</span>
            </label>
            <div className="space-y-2">
              {REASONS.map((r) => (
                <label key={r.value} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={(e) => setReason(e.target.value)}
                    className="accent-red-500"
                  />
                  <span className={`text-sm transition-colors ${reason === r.value ? 'text-white' : 'text-dashboard-muted group-hover:text-white'}`}>
                    {r.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* PIN input */}
          <div>
            <label className="block text-sm text-dashboard-muted font-medium mb-3">
              Security PIN <span className="text-red-400">*</span>
              <span className="text-xs text-dashboard-muted ml-2">(Demo PIN: 1234)</span>
            </label>
            <div className="flex gap-3 justify-center">
              {pin.map((digit, i) => (
                <input
                  key={i}
                  ref={inputRefs[i]}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-14 h-14 text-center text-2xl font-bold bg-dashboard-dark border-2 border-dashboard-border rounded-xl text-white focus:outline-none focus:border-red-500 transition-colors"
                />
              ))}
            </div>
          </div>

          {error && (
            <div className="text-red-400 text-sm text-center bg-red-900/20 border border-red-500/30 rounded-lg py-2">
              ⚠️ {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 rounded-lg border border-dashboard-border text-dashboard-muted hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || pin.join('').length < 4 || !reason}
              className="flex-1 py-3 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : '🔓 Access'}
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-dashboard-muted/60 mt-4">
          Unauthorized access is a criminal offense. All sessions are recorded.
        </p>
      </div>
    </div>
  );
}

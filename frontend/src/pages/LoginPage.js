import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

export default function LoginPage() {
  const { login, verifyTwoFactor, requiresTwoFactor, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState('credentials'); // credentials | two_factor
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [otp, setOtp] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [timeoutWarning, setTimeoutWarning] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate(location.state?.from?.pathname || '/', { replace: true });
  }, [isAuthenticated, navigate, location]);

  useEffect(() => {
    const reason = sessionStorage.getItem('logout_reason');
    if (reason === 'timeout') {
      toast.warning('Your session expired due to inactivity (10 min timeout).');
      sessionStorage.removeItem('logout_reason');
    }
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    if (!form.email || !form.password) return;

    setLoading(true);
    try {
      const result = await login(form.email.trim(), form.password);
      if (result.requiresTwoFactor) {
        setStep('two_factor');
        setOtpMessage(result.message || 'Verification code sent to your phone.');
        toast.info(result.message || 'OTP sent to your registered phone number.');
      }
    } catch (err) {
      toast.error(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTwoFactor(e) {
    e.preventDefault();
    if (!otp || otp.length < 6) return;

    setLoading(true);
    try {
      await verifyTwoFactor(otp);
      toast.success('Access granted. Welcome to the Security Dashboard.');
    } catch (err) {
      toast.error(err.message || 'Invalid verification code.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-dashboard-dark flex flex-col items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-red-600/20 border-2 border-red-500/50 rounded-2xl mb-4 text-4xl">
            🛡️
          </div>
          <h1 className="text-2xl font-bold text-white">Rural Security Dashboard</h1>
          <p className="text-dashboard-muted text-sm mt-1">Civilian Protection Intelligence System</p>
          <div className="flex items-center justify-center gap-2 mt-2 text-xs text-dashboard-muted">
            <span>🇳🇬</span>
            <span>Federal Republic of Nigeria</span>
            <span>·</span>
            <span>NDPR Compliant</span>
          </div>
        </div>

        {/* Card */}
        <div className="card p-8">
          {/* Security Notice */}
          <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3 mb-6 text-xs text-yellow-300">
            <div className="flex items-start gap-2">
              <span className="text-base">⚠️</span>
              <div>
                <div className="font-semibold mb-1">Restricted System — Authorized Personnel Only</div>
                <div className="text-yellow-400/80">
                  This system is strictly for defensive civilian protection. All access is logged and audited.
                  Unauthorized access is a criminal offense.
                </div>
              </div>
            </div>
          </div>

          {step === 'credentials' ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-dashboard-muted mb-1.5">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="input-field"
                  placeholder="your.name@domain.ng"
                  autoComplete="email"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dashboard-muted mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="input-field pr-10"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted hover:text-white"
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !form.email || !form.password}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>🔐 Secure Login</>
                )}
              </button>

              {/* Demo credentials notice */}
              <div className="mt-4 p-3 bg-blue-900/20 border border-blue-500/20 rounded-lg text-xs text-blue-300">
                <div className="font-semibold mb-1">Demo Mode Credentials:</div>
                <div>Email: <code className="bg-dashboard-dark px-1 rounded">admin@ruralsecu.ng</code></div>
                <div>Password: <code className="bg-dashboard-dark px-1 rounded">Admin@Secure2024!</code></div>
                <div className="text-blue-400/60 mt-1">Any credentials work in demo mode.</div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleTwoFactor} className="space-y-5">
              <div className="text-center mb-6">
                <div className="text-4xl mb-3">📱</div>
                <h3 className="font-bold text-white text-lg">Two-Factor Verification</h3>
                <p className="text-dashboard-muted text-sm mt-1">{otpMessage}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-dashboard-muted mb-1.5 text-center">
                  Enter 6-digit verification code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').substring(0, 6))}
                  className="input-field text-center text-2xl tracking-widest font-mono"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                  required
                  disabled={loading}
                />
                <p className="text-xs text-dashboard-muted text-center mt-1.5">Code expires in 5 minutes</p>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>✅ Verify & Enter</>
                )}
              </button>

              <button
                type="button"
                onClick={() => { setStep('credentials'); setOtp(''); }}
                className="w-full text-center text-xs text-dashboard-muted hover:text-white transition-colors"
              >
                ← Back to login
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-xs text-dashboard-muted space-y-1">
          <p>Session auto-expires after 10 minutes of inactivity</p>
          <p>End-to-end encrypted · JWT authenticated · Audit logged</p>
          <p className="text-dashboard-border">For access requests contact your security administrator</p>
        </div>
      </div>
    </div>
  );
}

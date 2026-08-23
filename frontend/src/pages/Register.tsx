import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

const s = {
  page: { minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' } as React.CSSProperties,
  card: { background: 'white', borderRadius: '16px', padding: '48px', width: '100%', maxWidth: '480px', boxShadow: '0 25px 50px rgba(0,0,0,0.15)' } as React.CSSProperties,
  label: { display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '6px' } as React.CSSProperties,
  input: { width: '100%', padding: '12px 16px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' as const, marginBottom: '16px' },
  select: { width: '100%', padding: '12px 16px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' as const, marginBottom: '16px', background: 'white' },
  btn: { width: '100%', padding: '14px', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', marginTop: '8px' } as React.CSSProperties,
  error: { background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', color: '#dc2626', fontSize: '14px' },
};

const Register = () => {
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'PATIENT',
    specialization: '', workingHours: '09:00-17:00', slotDuration: 30
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const set = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', form);
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ width: '60px', height: '60px', background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px' }}>🏥</div>
          <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Create Account</h1>
          <p style={{ color: '#666', marginTop: '8px', fontSize: '14px' }}>Join HealthCare+ today</p>
        </div>

        {error && <div style={s.error}>{error}</div>}

        <form onSubmit={handleRegister}>
          <label style={s.label}>Full Name</label>
          <input style={s.input} type="text" placeholder="John Doe" required onChange={e => set('name', e.target.value)} />

          <label style={s.label}>Email Address</label>
          <input style={s.input} type="email" placeholder="you@example.com" required onChange={e => set('email', e.target.value)} />

          <label style={s.label}>Password</label>
          <input style={s.input} type="password" placeholder="Create a strong password" required onChange={e => set('password', e.target.value)} />

          <label style={s.label}>I am a...</label>
          <select style={s.select} value={form.role} onChange={e => set('role', e.target.value)}>
            <option value="PATIENT">Patient</option>
            <option value="DOCTOR">Doctor</option>
            <option value="ADMIN">Admin</option>
          </select>

          {form.role === 'DOCTOR' && (
            <>
              <label style={s.label}>Specialization</label>
              <input style={s.input} type="text" placeholder="e.g., Cardiologist, Dermatologist" required onChange={e => set('specialization', e.target.value)} />
              <label style={s.label}>Working Hours (e.g., 09:00-17:00)</label>
              <input style={s.input} type="text" placeholder="09:00-17:00" defaultValue="09:00-17:00" onChange={e => set('workingHours', e.target.value)} />
              <label style={s.label}>Slot Duration (minutes)</label>
              <input style={s.input} type="number" defaultValue={30} onChange={e => set('slotDuration', parseInt(e.target.value))} />
            </>
          )}

          <button type="submit" disabled={loading} style={{ ...s.btn, background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea, #764ba2)', cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: '#666' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#667eea', fontWeight: '600', textDecoration: 'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;

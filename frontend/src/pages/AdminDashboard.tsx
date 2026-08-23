import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f0f4f8', fontFamily: 'system-ui, sans-serif' },
  nav: { background: 'linear-gradient(135deg, #667eea, #764ba2)', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' },
  navTitle: { color: 'white', fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' },
  navUser: { color: 'rgba(255,255,255,0.9)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '16px' },
  logoutBtn: { background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  content: { padding: '32px', maxWidth: '1200px', margin: '0 auto' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' },
  card: { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' },
  cardTitle: { fontSize: '18px', fontWeight: '700', color: '#1a1a2e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' },
  doctorCard: { background: 'white', borderRadius: '10px', padding: '16px', border: '1px solid #e5e7eb', marginBottom: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' },
  badge: { display: 'inline-block', padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600' },
  btn: { padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  input: { width: '100%', padding: '10px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' as const },
  textarea: { width: '100%', padding: '10px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const },
  label: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' },
  statCard: { background: 'white', borderRadius: '12px', padding: '20px', border: '1px solid #e5e7eb', textAlign: 'center' as const },
};

const statusColors: Record<string, { bg: string; color: string }> = {
  SCHEDULED: { bg: '#dcfce7', color: '#16a34a' },
  COMPLETED: { bg: '#dbeafe', color: '#1d4ed8' },
  CANCELLED: { bg: '#fee2e2', color: '#dc2626' },
  HOLD: { bg: '#fef3c7', color: '#d97706' },
};

const urgencyColors: Record<string, { bg: string; color: string }> = {
  High: { bg: '#fee2e2', color: '#dc2626' },
  Medium: { bg: '#fef3c7', color: '#d97706' },
  Low: { bg: '#dcfce7', color: '#16a34a' },
};

const AdminDashboard = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [leaveModal, setLeaveModal] = useState<any>(null);
  const [leaveDate, setLeaveDate] = useState('');
  const navigate = useNavigate();
  const name = localStorage.getItem('name') || 'Admin';

  useEffect(() => { fetchDoctors(); }, []);

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/admin/doctors');
      setDoctors(res.data);
    } catch (e) { console.error(e); }
  };

  const handleMarkLeave = async () => {
    if (!leaveDate || !leaveModal) return;
    setLoading(true);
    try {
      await api.post(`/admin/doctors/${leaveModal.id}/leave`, { date: leaveDate });
      alert(`Leave marked for Dr. ${leaveModal.name}. Affected patients have been notified.`);
      setLeaveModal(null);
      setLeaveDate('');
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to mark leave');
    } finally { setLoading(false); }
  };

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navTitle}>🏥 HealthCare+ <span style={{ fontSize: '13px', fontWeight: '400', opacity: 0.8 }}>Admin Portal</span></div>
        <div style={styles.navUser}>
          <span>👤 {name}</span>
          <button style={styles.logoutBtn} onClick={() => { localStorage.clear(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Dashboard Overview</h2>
          <p style={{ color: '#6b7280', marginTop: '4px' }}>Manage doctors, leaves, and clinic operations</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: 'Total Doctors', value: doctors.length, icon: '👨‍⚕️', color: '#667eea' },
            { label: 'Active Specializations', value: [...new Set(doctors.map((d: any) => d.doctorProfile?.specialization))].filter(Boolean).length, icon: '🏷️', color: '#10b981' },
            { label: 'System Status', value: 'Online', icon: '✅', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} style={styles.statCard}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>{stat.icon}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>👨‍⚕️ Registered Doctors</h3>
          {doctors.length === 0 ? (
            <p style={{ color: '#9ca3af', textAlign: 'center', padding: '32px' }}>No doctors registered yet. Doctors can self-register.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {doctors.map((doc: any) => (
                <div key={doc.id} style={{ ...styles.doctorCard, borderLeft: '4px solid #667eea' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ fontWeight: '700', color: '#1a1a2e', margin: '0 0 4px' }}>Dr. {doc.name}</h4>
                      <span style={{ ...styles.badge, background: '#ede9fe', color: '#7c3aed', fontSize: '11px' }}>
                        {doc.doctorProfile?.specialization || 'General'}
                      </span>
                    </div>
                    <div style={{ width: '40px', height: '40px', background: '#f0f4f8', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>👨‍⚕️</div>
                  </div>
                  <div style={{ marginTop: '12px', fontSize: '13px', color: '#6b7280' }}>
                    <div>⏰ {doc.doctorProfile?.workingHours || 'N/A'}</div>
                    <div>📧 {doc.email}</div>
                  </div>
                  <button
                    style={{ ...styles.btn, background: '#fef3c7', color: '#d97706', marginTop: '12px', width: '100%' }}
                    onClick={() => setLeaveModal(doc)}
                  >
                    📅 Mark on Leave
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Leave Modal */}
      {leaveModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '400px', boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>
            <h3 style={{ fontWeight: '700', fontSize: '18px', marginBottom: '8px' }}>Mark Dr. {leaveModal.name} on Leave</h3>
            <p style={{ color: '#dc2626', fontSize: '13px', marginBottom: '20px', background: '#fee2e2', padding: '10px', borderRadius: '6px' }}>
              ⚠️ Patients with appointments on this date will be automatically cancelled and notified by email.
            </p>
            <label style={styles.label}>Leave Date</label>
            <input type="date" style={{ ...styles.input, marginBottom: '20px' }} value={leaveDate} onChange={e => setLeaveDate(e.target.value)} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button style={{ ...styles.btn, flex: 1, background: '#e5e7eb', color: '#374151', padding: '12px' }} onClick={() => { setLeaveModal(null); setLeaveDate(''); }}>Cancel</button>
              <button style={{ ...styles.btn, flex: 1, background: '#dc2626', color: 'white', padding: '12px' }} onClick={handleMarkLeave} disabled={loading}>
                {loading ? 'Processing...' : 'Confirm Leave'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

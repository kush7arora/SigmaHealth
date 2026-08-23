import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f0f4f8', fontFamily: 'system-ui, sans-serif' },
  nav: { background: 'linear-gradient(135deg, #10b981, #059669)', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' },
  navTitle: { color: 'white', fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' },
  logoutBtn: { background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  content: { padding: '32px', maxWidth: '1200px', margin: '0 auto' },
  card: { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' },
  apptCard: { background: '#f9fafb', borderRadius: '10px', padding: '16px', border: '1px solid #e5e7eb', marginBottom: '12px', cursor: 'pointer', transition: 'all 0.2s' },
  badge: { display: 'inline-block', padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600' },
  btn: { padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  textarea: { width: '100%', padding: '10px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, fontFamily: 'system-ui, sans-serif' },
  label: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px', marginTop: '12px' },
};

const urgencyConfig: Record<string, { bg: string; color: string; icon: string }> = {
  High: { bg: '#fee2e2', color: '#dc2626', icon: '🔴' },
  Medium: { bg: '#fef3c7', color: '#d97706', icon: '🟡' },
  Low: { bg: '#dcfce7', color: '#16a34a', icon: '🟢' },
};

const statusConfig: Record<string, { bg: string; color: string }> = {
  SCHEDULED: { bg: '#dcfce7', color: '#16a34a' },
  COMPLETED: { bg: '#dbeafe', color: '#1d4ed8' },
  CANCELLED: { bg: '#fee2e2', color: '#dc2626' },
  HOLD: { bg: '#fef3c7', color: '#d97706' },
};

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedAppt, setSelectedAppt] = useState<any>(null);
  const [notes, setNotes] = useState('');
  const [prescription, setPrescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const name = localStorage.getItem('name') || 'Doctor';

  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/doctor/appointments');
      setAppointments(res.data.filter((a: any) => a.status !== 'HOLD'));
    } catch (e) { console.error(e); }
  };

  const submitNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/doctor/appointments/${selectedAppt.id}/notes`, { notes, prescription });
      alert('Post-visit notes submitted! AI summary generated for patient.');
      setSelectedAppt(null);
      setNotes('');
      setPrescription('');
      fetchAppointments();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to submit notes');
    } finally { setSubmitting(false); }
  };

  const todayAppts = appointments.filter((a: any) => {
    const apptDate = new Date(a.startTime).toDateString();
    return apptDate === new Date().toDateString() && a.status === 'SCHEDULED';
  });
  const upcoming = appointments.filter((a: any) => a.status === 'SCHEDULED');
  const completed = appointments.filter((a: any) => a.status === 'COMPLETED');

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navTitle}>🏥 HealthCare+ <span style={{ fontSize: '13px', fontWeight: '400', opacity: 0.8 }}>Doctor Portal</span></div>
        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span>👨‍⚕️ Dr. {name}</span>
          <button style={styles.logoutBtn} onClick={() => { localStorage.clear(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Good day, Dr. {name}!</h2>
          <p style={{ color: '#6b7280', marginTop: '4px' }}>Here is your schedule and patient overview</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: "Today's Appointments", value: todayAppts.length, icon: '📅', color: '#10b981' },
            { label: 'Upcoming', value: upcoming.length, icon: '⏳', color: '#667eea' },
            { label: 'Completed', value: completed.length, icon: '✅', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>{stat.icon}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: selectedAppt ? '1fr 1fr' : '1fr', gap: '24px' }}>
          {/* Appointment List */}
          <div style={styles.card}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a2e', marginBottom: '16px' }}>📋 All Appointments</h3>
            {appointments.length === 0 ? (
              <p style={{ color: '#9ca3af', textAlign: 'center', padding: '32px' }}>No appointments yet.</p>
            ) : (
              appointments.map((appt: any) => {
                const sc = statusConfig[appt.status] || { bg: '#f3f4f6', color: '#374151' };
                const urgency = appt.medicalRecord?.urgencyLevel || 'Medium';
                const uc = urgencyConfig[urgency];
                return (
                  <div
                    key={appt.id}
                    style={{ ...styles.apptCard, border: selectedAppt?.id === appt.id ? '2px solid #10b981' : '1px solid #e5e7eb' }}
                    onClick={() => appt.status === 'SCHEDULED' ? setSelectedAppt(appt) : null}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ fontWeight: '700', margin: '0 0 4px', color: '#1a1a2e' }}>👤 {appt.patient.name}</h4>
                        <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>🕐 {new Date(appt.startTime).toLocaleString()}</p>
                      </div>
                      <span style={{ ...styles.badge, background: sc.bg, color: sc.color }}>{appt.status}</span>
                    </div>

                    {appt.medicalRecord && (
                      <div style={{ marginTop: '12px', padding: '10px', background: uc.bg, borderRadius: '8px', borderLeft: `3px solid ${uc.color}` }}>
                        <div style={{ fontSize: '12px', fontWeight: '700', color: uc.color, marginBottom: '4px' }}>
                          {uc.icon} Urgency: {urgency}
                        </div>
                        <p style={{ margin: 0, fontSize: '12px', color: '#374151' }}>
                          {appt.medicalRecord.preVisitSummary?.slice(0, 150)}...
                        </p>
                      </div>
                    )}

                    {appt.status === 'SCHEDULED' && (
                      <div style={{ marginTop: '8px', fontSize: '12px', color: '#10b981', fontWeight: '600' }}>
                        Click to submit post-visit notes →
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Post-Visit Form */}
          {selectedAppt && (
            <div style={styles.card}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a2e', marginBottom: '4px' }}>📝 Post-Visit Notes</h3>
              <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '16px' }}>Patient: <strong>{selectedAppt.patient.name}</strong></p>

              {selectedAppt.medicalRecord?.preVisitSummary && (
                <div style={{ background: '#f0f4f8', borderRadius: '8px', padding: '12px', marginBottom: '16px', fontSize: '13px' }}>
                  <div style={{ fontWeight: '700', marginBottom: '6px', color: '#374151' }}>🤖 AI Pre-Visit Summary:</div>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#4b5563', fontSize: '12px', fontFamily: 'system-ui' }}>{selectedAppt.medicalRecord.preVisitSummary}</pre>
                </div>
              )}

              <form onSubmit={submitNotes}>
                <label style={styles.label}>Clinical Notes *</label>
                <textarea
                  style={{ ...styles.textarea, minHeight: '100px' }}
                  placeholder="Diagnosis, observations, treatment provided..."
                  value={notes} onChange={e => setNotes(e.target.value)} required
                />
                <label style={styles.label}>Prescription / Medication *</label>
                <textarea
                  style={{ ...styles.textarea, minHeight: '80px' }}
                  placeholder="e.g., Paracetamol 500mg - twice daily for 5 days..."
                  value={prescription} onChange={e => setPrescription(e.target.value)} required
                />
                <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button type="button" style={{ ...styles.btn, background: '#e5e7eb', color: '#374151', flex: 1 }} onClick={() => setSelectedAppt(null)}>Cancel</button>
                  <button type="submit" disabled={submitting} style={{ ...styles.btn, background: submitting ? '#9ca3af' : 'linear-gradient(135deg, #10b981, #059669)', color: 'white', flex: 2 }}>
                    {submitting ? '🤖 Generating AI Summary...' : '✅ Submit & Generate Summary'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;

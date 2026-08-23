import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f0f4f8', fontFamily: 'system-ui, sans-serif' },
  nav: { background: 'linear-gradient(135deg, #667eea, #764ba2)', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' },
  navTitle: { color: 'white', fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' },
  logoutBtn: { background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  content: { padding: '32px', maxWidth: '1200px', margin: '0 auto' },
  card: { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' },
  badge: { display: 'inline-block', padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600' },
  btn: { padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  input: { padding: '10px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' as const },
  textarea: { width: '100%', padding: '12px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, fontFamily: 'system-ui, sans-serif', minHeight: '120px' },
  label: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px', marginTop: '12px' },
};

const statusConfig: Record<string, { bg: string; color: string; label: string }> = {
  SCHEDULED: { bg: '#dcfce7', color: '#16a34a', label: '✅ Scheduled' },
  COMPLETED: { bg: '#dbeafe', color: '#1d4ed8', label: '🏁 Completed' },
  CANCELLED: { bg: '#fee2e2', color: '#dc2626', label: '❌ Cancelled' },
  HOLD: { bg: '#fef3c7', color: '#d97706', label: '⏳ Hold' },
};

const PatientDashboard = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState<'doctors' | 'appointments'>('doctors');
  const [bookingStep, setBookingStep] = useState<'none' | 'datetime' | 'symptoms'>('none');
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [slotDate, setSlotDate] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [holdSlot, setHoldSlot] = useState<any>(null);
  const [holdTimer, setHoldTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [expandedAppt, setExpandedAppt] = useState<string | null>(null);
  const navigate = useNavigate();
  const name = localStorage.getItem('name') || 'Patient';

  useEffect(() => {
    fetchDoctors();
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (holdSlot) {
      setHoldTimer(10 * 60);
      const interval = setInterval(() => {
        setHoldTimer(t => {
          if (t <= 1) { clearInterval(interval); setHoldSlot(null); setBookingStep('none'); return 0; }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [holdSlot]);

  const fetchDoctors = async (spec = '') => {
    try {
      const res = await api.get(`/patient/doctors?specialization=${spec}`);
      setDoctors(res.data);
    } catch (e) { console.error(e); }
  };

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/patient/appointments');
      setAppointments(res.data.filter((a: any) => a.status !== 'HOLD'));
    } catch (e) { console.error(e); }
  };

  const handleStartBook = (doctor: any) => {
    setSelectedDoctor(doctor);
    setBookingStep('datetime');
  };

  const handleHoldSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotDate || !slotTime) return;
    setLoading(true);
    try {
      const startTime = new Date(`${slotDate}T${slotTime}:00`);
      const endTime = new Date(startTime.getTime() + (selectedDoctor.doctorProfile?.slotDuration || 30) * 60000);
      const res = await api.post('/patient/appointments/hold', {
        doctorId: selectedDoctor.id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      });
      setHoldSlot(res.data);
      setBookingStep('symptoms');
    } catch (err: any) {
      alert(err.response?.data?.error || 'This slot is not available. Please choose another time.');
    } finally { setLoading(false); }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) { alert('Please describe your symptoms.'); return; }
    setLoading(true);
    try {
      await api.post('/patient/appointments/book', { appointmentId: holdSlot.id, symptoms });
      setBookingStep('none');
      setHoldSlot(null);
      setSymptoms('');
      setSelectedDoctor(null);
      setSlotDate('');
      setSlotTime('');
      setView('appointments');
      fetchAppointments();
      alert('✅ Appointment booked! You will receive a confirmation email shortly.');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to book appointment.');
    } finally { setLoading(false); }
  };

  const timerLabel = holdTimer > 0 ? `${Math.floor(holdTimer / 60)}:${String(holdTimer % 60).padStart(2, '0')}` : '0:00';

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navTitle}>🏥 HealthCare+ <span style={{ fontSize: '13px', fontWeight: '400', opacity: 0.8 }}>Patient Portal</span></div>
        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span>👤 {name}</span>
          <button style={styles.logoutBtn} onClick={() => { localStorage.clear(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Welcome, {name}!</h2>
          <p style={{ color: '#6b7280', marginTop: '4px' }}>Manage your appointments and health records</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: 'Upcoming Appointments', value: appointments.filter((a: any) => a.status === 'SCHEDULED').length, icon: '📅', color: '#667eea' },
            { label: 'Completed Visits', value: appointments.filter((a: any) => a.status === 'COMPLETED').length, icon: '✅', color: '#10b981' },
            { label: 'Available Doctors', value: doctors.length, icon: '👨‍⚕️', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>{stat.icon}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Booking Flow Modal */}
        {bookingStep !== 'none' && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '500px', boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>
              {bookingStep === 'datetime' && (
                <>
                  <h3 style={{ fontWeight: '700', fontSize: '20px', marginBottom: '4px' }}>📅 Select a Time Slot</h3>
                  <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>Booking with <strong>Dr. {selectedDoctor?.name}</strong> ({selectedDoctor?.doctorProfile?.specialization})</p>
                  <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px' }}>⏰ Working Hours: {selectedDoctor?.doctorProfile?.workingHours || '09:00-17:00'}</p>
                  <form onSubmit={handleHoldSlot}>
                    <label style={styles.label}>Date</label>
                    <input type="date" required min={new Date().toISOString().split('T')[0]} value={slotDate} onChange={e => setSlotDate(e.target.value)} style={{ ...styles.input, width: '100%', display: 'block', marginBottom: '12px' }} />
                    <label style={styles.label}>Time</label>
                    <input type="time" required value={slotTime} onChange={e => setSlotTime(e.target.value)} style={{ ...styles.input, width: '100%', display: 'block', marginBottom: '20px' }} />
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button type="button" style={{ ...styles.btn, background: '#e5e7eb', color: '#374151', flex: 1 }} onClick={() => { setBookingStep('none'); setSelectedDoctor(null); }}>Cancel</button>
                      <button type="submit" disabled={loading} style={{ ...styles.btn, background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', flex: 2 }}>
                        {loading ? 'Checking availability...' : 'Hold This Slot →'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {bookingStep === 'symptoms' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h3 style={{ fontWeight: '700', fontSize: '20px', margin: 0 }}>🩺 Describe Your Symptoms</h3>
                    <span style={{ background: holdTimer < 120 ? '#fee2e2' : '#dcfce7', color: holdTimer < 120 ? '#dc2626' : '#16a34a', padding: '4px 10px', borderRadius: '999px', fontSize: '13px', fontWeight: '700' }}>
                      ⏱ {timerLabel}
                    </span>
                  </div>
                  <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '16px' }}>
                    Your slot is held for <strong>{timerLabel}</strong>. An AI pre-visit summary will be generated for your doctor.
                  </p>
                  <div style={{ background: '#f0f4f8', borderRadius: '8px', padding: '12px', marginBottom: '16px', fontSize: '13px', color: '#374151' }}>
                    🤖 <strong>AI-powered:</strong> Your symptoms will be analyzed to determine urgency level and generate relevant questions for your doctor.
                  </div>
                  <form onSubmit={handleBook}>
                    <textarea
                      style={styles.textarea}
                      placeholder="Describe your symptoms in detail. E.g., I have had a persistent headache for 3 days, along with mild fever and fatigue..."
                      value={symptoms} onChange={e => setSymptoms(e.target.value)} required
                    />
                    <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                      <button type="button" style={{ ...styles.btn, background: '#e5e7eb', color: '#374151', flex: 1 }} onClick={() => { setBookingStep('none'); setHoldSlot(null); }}>Cancel</button>
                      <button type="submit" disabled={loading} style={{ ...styles.btn, background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', flex: 2 }}>
                        {loading ? '🤖 Generating AI Summary...' : '✅ Confirm Appointment'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'white', borderRadius: '10px', padding: '4px', border: '1px solid #e5e7eb', width: 'fit-content' }}>
          {[
            { key: 'doctors', label: '🔍 Find Doctors' },
            { key: 'appointments', label: '📋 My Appointments' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setView(tab.key as any)}
              style={{ ...styles.btn, background: view === tab.key ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'transparent', color: view === tab.key ? 'white' : '#6b7280', padding: '10px 20px' }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Find Doctors */}
        {view === 'doctors' && (
          <div style={styles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontWeight: '700', fontSize: '18px', margin: 0 }}>Available Doctors</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text" placeholder="Search by specialization..." value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && fetchDoctors(searchTerm)}
                  style={{ ...styles.input, width: '240px' }}
                />
                <button onClick={() => fetchDoctors(searchTerm)} style={{ ...styles.btn, background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white' }}>Search</button>
                {searchTerm && <button onClick={() => { setSearchTerm(''); fetchDoctors(''); }} style={{ ...styles.btn, background: '#e5e7eb', color: '#374151' }}>Clear</button>}
              </div>
            </div>
            {doctors.length === 0 ? (
              <p style={{ color: '#9ca3af', textAlign: 'center', padding: '48px' }}>No doctors found.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                {doctors.map((doc: any) => (
                  <div key={doc.id} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', background: '#fafafa', borderTop: '4px solid #667eea' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px' }}>👨‍⚕️</div>
                      <div>
                        <h4 style={{ fontWeight: '700', margin: 0, color: '#1a1a2e' }}>Dr. {doc.name}</h4>
                        <span style={{ ...styles.badge, background: '#ede9fe', color: '#7c3aed', fontSize: '11px' }}>{doc.doctorProfile?.specialization}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '12px' }}>
                      <div>⏰ {doc.doctorProfile?.workingHours}</div>
                      <div>⏱ {doc.doctorProfile?.slotDuration} min slots</div>
                    </div>
                    <button
                      onClick={() => handleStartBook(doc)}
                      style={{ ...styles.btn, background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', width: '100%' }}
                    >
                      Book Appointment
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Appointments */}
        {view === 'appointments' && (
          <div style={styles.card}>
            <h3 style={{ fontWeight: '700', fontSize: '18px', margin: '0 0 20px' }}>My Appointments</h3>
            {appointments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px', color: '#9ca3af' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📅</div>
                <p>No appointments yet. <button style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', fontWeight: '600', fontSize: '14px' }} onClick={() => setView('doctors')}>Find a doctor →</button></p>
              </div>
            ) : (
              appointments.map((appt: any) => {
                const sc = statusConfig[appt.status] || { bg: '#f3f4f6', color: '#374151', label: appt.status };
                const isExpanded = expandedAppt === appt.id;
                return (
                  <div key={appt.id} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', marginBottom: '12px', overflow: 'hidden' }}>
                    <div
                      style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: '#fafafa' }}
                      onClick={() => setExpandedAppt(isExpanded ? null : appt.id)}
                    >
                      <div>
                        <h4 style={{ fontWeight: '700', margin: '0 0 4px', color: '#1a1a2e' }}>Dr. {appt.doctor.name}</h4>
                        <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>
                          {appt.doctor.doctorProfile?.specialization} · {new Date(appt.startTime).toLocaleString()}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ ...styles.badge, background: sc.bg, color: sc.color }}>{sc.label}</span>
                        <span style={{ color: '#9ca3af' }}>{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    </div>

                    {isExpanded && appt.medicalRecord && (
                      <div style={{ padding: '16px', borderTop: '1px solid #e5e7eb', background: 'white' }}>
                        {appt.medicalRecord.symptoms && (
                          <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '4px' }}>🩺 Your Symptoms</div>
                            <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>{appt.medicalRecord.symptoms}</p>
                          </div>
                        )}
                        {appt.medicalRecord.postVisitSummary && (
                          <div style={{ background: 'linear-gradient(135deg, #dbeafe, #ede9fe)', borderRadius: '8px', padding: '16px', marginTop: '8px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#1d4ed8', marginBottom: '8px' }}>🤖 AI Post-Visit Summary</div>
                            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#374151', fontSize: '13px', fontFamily: 'system-ui' }}>{appt.medicalRecord.postVisitSummary}</pre>
                          </div>
                        )}
                        {appt.medicalRecord.prescription && (
                          <div style={{ background: '#f0fdf4', borderRadius: '8px', padding: '12px', marginTop: '8px', border: '1px solid #bbf7d0' }}>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#16a34a', marginBottom: '4px' }}>💊 Prescription</div>
                            <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{appt.medicalRecord.prescription}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;

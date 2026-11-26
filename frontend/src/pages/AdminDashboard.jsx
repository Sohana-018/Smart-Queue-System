import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';

const AdminDashboard = () => {
  const [tickets, setTickets] = useState([]);
  const [actionError, setActionError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);

  const fetchTickets = useCallback(async (manual = false) => {
    try {
      if (manual) setIsRefreshing(true);
      const res = await axios.get(`${API_BASE_URL}/api/tickets`);
      setTickets(res.data);
      setActionError(null);
    } catch (e) {
      console.error("Fetch error", e);
      if (manual) setActionError("Could not fetch tickets. Check if the server is running.");
    } finally {
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/tickets`);
        if (isMounted) setTickets(res.data);
      } catch (e) {
        console.error("Initial fetch error", e);
      }
    };
    load();
    const interval = setInterval(() => fetchTickets(false), 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [fetchTickets]);

  const updateStatus = async (id, newStatus) => {
    try {
      setIsActionPending(true);
      setActionError(null);
      await axios.patch(`${API_BASE_URL}/api/tickets/${id}`, { status: newStatus });
      await fetchTickets(false);
    } catch (err) {
      console.error("Status update error", err);
      setActionError(err.response?.data?.error || "Failed to update ticket status. Please try again.");
    } finally {
      setIsActionPending(false);
    }
  };

  const waiting = tickets.filter(t => t.status === 'Waiting');
  const serving = tickets.find(t => t.status === 'Serving');
  const completed = tickets.filter(t => t.status === 'Completed');

  // Format relative minutes
  const getElapsedMinutes = (dateStr) => {
    if (!dateStr) return '';
    const diffMin = Math.round((new Date() - new Date(dateStr)) / 60000);
    if (diffMin <= 0) return 'Just now';
    return `${diffMin}m ago`;
  };

  // Bulletproof Average Wait Time Calculation
  const calculateAvgWait = () => {
    const validTickets = completed.filter(t => t.joinedAt && t.completedAt);
    if (validTickets.length === 0) return "0.0";

    const totalMillis = validTickets.reduce((acc, t) => {
      const diff = Math.max(0, new Date(t.completedAt) - new Date(t.joinedAt));
      return acc + diff;
    }, 0);

    const avgMinutes = totalMillis / validTickets.length / 60000;
    return isNaN(avgMinutes) ? "0.0" : avgMinutes.toFixed(1);
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      backgroundColor: 'var(--bg-app)',
      padding: '36px 24px 60px',
      maxWidth: '1200px',
      margin: '0 auto',
      width: '100%'
    }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '800',
            letterSpacing: '-0.7px',
            color: 'var(--text-main)',
            marginBottom: '4px'
          }}>
            Staff Analytics & Counter Control
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Live queue management, caller actions, and throughput analytics.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Live Sync Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '20px',
            backgroundColor: 'var(--success-light)',
            color: 'var(--success)',
            border: '1px solid var(--success-border)',
            fontSize: '13px',
            fontWeight: '700'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--success)',
              animation: 'pulseGlow 2s infinite'
            }} />
            <span>Live Sync Active</span>
          </div>

          <button
            onClick={() => fetchTickets(true)}
            disabled={isRefreshing}
            style={{
              padding: '8px 16px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-main)',
              fontSize: '13px',
              fontWeight: '600',
              cursor: isRefreshing ? 'wait' : 'pointer',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            {isRefreshing ? '🔄 Refreshing...' : '🔄 Refresh'}
          </button>
        </div>
      </div>

      {actionError && (
        <div style={{
          backgroundColor: 'var(--danger-light)',
          color: 'var(--danger-hover)',
          border: '1px solid var(--danger-border)',
          padding: '14px 20px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '24px',
          fontSize: '14px',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>⚠️</span>
          <span>{actionError}</span>
        </div>
      )}

      {/* KPI METRICS BAR */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '20px',
        marginBottom: '32px'
      }}>
        {/* Metric 1 */}
        <div style={kpiCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={kpiLabel}>Current Line</span>
              <div style={kpiValue}>{waiting.length + (serving ? 1 : 0)}</div>
            </div>
            <div style={{ ...kpiIconWrapper, backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderColor: 'var(--primary-border)' }}>
              👥
            </div>
          </div>
          <div style={kpiSub}>{waiting.length} waiting · {serving ? 1 : 0} in service</div>
        </div>

        {/* Metric 2 */}
        <div style={kpiCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={kpiLabel}>Served Today</span>
              <div style={kpiValue}>{completed.length}</div>
            </div>
            <div style={{ ...kpiIconWrapper, backgroundColor: 'var(--success-light)', color: 'var(--success)', borderColor: 'var(--success-border)' }}>
              ✅
            </div>
          </div>
          <div style={kpiSub}>Total customers completed</div>
        </div>

        {/* Metric 3 */}
        <div style={kpiCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={kpiLabel}>Avg Wait Time</span>
              <div style={kpiValue}>
                {calculateAvgWait()} <span style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-muted)' }}>min</span>
              </div>
            </div>
            <div style={{ ...kpiIconWrapper, backgroundColor: 'var(--warning-light)', color: 'var(--warning)', borderColor: 'var(--warning-border)' }}>
              ⏱️
            </div>
          </div>
          <div style={kpiSub}>Calculated from ticket timestamps</div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN WORKSPACE */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '24px',
        alignItems: 'start'
      }}>
        
        {/* ACTIVE SERVICE COUNTER */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          padding: '30px',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '18px',
            borderBottom: '1px solid var(--border)',
            marginBottom: '24px'
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
              Counter #1 Station
            </h2>
            <span style={{
              fontSize: '12px',
              fontWeight: '700',
              padding: '4px 10px',
              borderRadius: '20px',
              backgroundColor: serving ? 'var(--success-light)' : 'var(--bg-subtle)',
              color: serving ? 'var(--success)' : 'var(--text-muted)',
              border: `1px solid ${serving ? 'var(--success-border)' : 'var(--border)'}`
            }}>
              {serving ? '● COUNTER BUSY' : '○ COUNTER READY'}
            </span>
          </div>

          {serving ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Currently Serving
              </span>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '84px',
                fontWeight: '800',
                color: 'var(--primary)',
                lineHeight: 1.1,
                margin: '10px 0 16px',
                letterSpacing: '-2px'
              }}>
                #{serving.ticketNumber}
              </div>

              {serving.customerName && serving.customerName !== 'Customer' && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-subtle)',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--text-main)',
                  marginBottom: '24px'
                }}>
                  <span>👤</span>
                  <span>Customer: {serving.customerName}</span>
                </div>
              )}

              <div style={{ marginTop: '12px' }}>
                <button
                  onClick={() => updateStatus(serving._id, 'Completed')}
                  disabled={isActionPending}
                  style={{
                    width: '100%',
                    padding: '16px',
                    backgroundColor: 'var(--danger)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: isActionPending ? 'wait' : 'pointer',
                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <span>✓</span>
                  <span>Finish & Mark Completed</span>
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 16px' }}>
              <div style={{
                width: '72px',
                height: '72px',
                margin: '0 auto 16px',
                borderRadius: '24px',
                backgroundColor: 'var(--primary-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '34px',
                border: '1px solid var(--primary-border)'
              }}>
                🛎️
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px' }}>
                Counter is Open
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '320px', margin: '0 auto 28px' }}>
                {waiting.length > 0
                  ? `There are ${waiting.length} customer(s) waiting in the queue.`
                  : 'All customers have been served. Waiting for new arrivals.'}
              </p>

              {waiting.length > 0 ? (
                <button
                  onClick={() => updateStatus(waiting[0]._id, 'Serving')}
                  disabled={isActionPending}
                  style={{
                    width: '100%',
                    padding: '18px',
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: isActionPending ? 'wait' : 'pointer',
                    boxShadow: '0 4px 16px rgba(37, 99, 235, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px'
                  }}
                >
                  <span>📢</span>
                  <span>CALL NEXT TICKET (#{waiting[0].ticketNumber})</span>
                </button>
              ) : (
                <div style={{
                  padding: '14px',
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                  fontWeight: '600'
                }}>
                  No queue pending
                </div>
              )}
            </div>
          )}
        </div>

        {/* WAITING QUEUE LIST */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          padding: '30px',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '18px',
            borderBottom: '1px solid var(--border)',
            marginBottom: '20px'
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
              Waiting Line
            </h2>
            <span style={{
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              padding: '3px 10px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              {waiting.length} in line
            </span>
          </div>

          <div style={{ maxHeight: '420px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {waiting.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>☕</div>
                <div style={{ fontWeight: '600', fontSize: '15px' }}>Queue is currently empty</div>
                <div style={{ fontSize: '13px', marginTop: '4px' }}>New tickets will appear here automatically.</div>
              </div>
            ) : (
              waiting.map((t, idx) => (
                <div
                  key={t._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: idx === 0 ? 'var(--primary-light)' : 'var(--bg-subtle)',
                    border: `1px solid ${idx === 0 ? 'var(--primary-border)' : 'var(--border)'}`,
                    transition: 'transform 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '18px',
                      fontWeight: '800',
                      color: idx === 0 ? 'var(--primary)' : 'var(--text-main)'
                    }}>
                      #{t.ticketNumber}
                    </span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-main)' }}>
                        {t.customerName || 'Customer'}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {getElapsedMinutes(t.joinedAt)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {idx === 0 && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '700',
                        backgroundColor: 'var(--primary)',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '6px'
                      }}>
                        NEXT
                      </span>
                    )}
                    <button
                      onClick={() => updateStatus(t._id, 'Serving')}
                      disabled={isActionPending}
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '700',
                        backgroundColor: 'white',
                        color: 'var(--primary)',
                        border: '1px solid var(--primary-border)',
                        borderRadius: '6px',
                        cursor: isActionPending ? 'wait' : 'pointer'
                      }}
                    >
                      Call
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

// Styles
const kpiCard = {
  backgroundColor: 'var(--bg-surface)',
  borderRadius: 'var(--radius-lg)',
  padding: '24px',
  boxShadow: 'var(--shadow-md)',
  border: '1px solid var(--border)',
};

const kpiLabel = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '700',
  letterSpacing: '0.8px',
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
  marginBottom: '6px'
};

const kpiValue = {
  fontSize: '36px',
  fontWeight: '800',
  color: 'var(--text-main)',
  letterSpacing: '-1px',
  lineHeight: 1.1
};

const kpiSub = {
  marginTop: '8px',
  fontSize: '12px',
  color: 'var(--text-light)',
  fontWeight: '500'
};

const kpiIconWrapper = {
  width: '44px',
  height: '44px',
  borderRadius: '12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '20px',
  border: '1px solid transparent'
};

export default AdminDashboard;

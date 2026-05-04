
import React, { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { dashboardApi, messageApi, getAxiosErrorMessage } from '../../services/api';
import type { DashboardData, MessageDto } from '../../services/types';

const isToday = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const ClientDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentDateTime, setCurrentDateTime] = useState('');
  const [hasNewReply, setHasNewReply] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await dashboardApi.getUpcoming(); // token handled inside service
      setDashboardData(data);
    } catch (err: any) {
      const msg = getAxiosErrorMessage(err, 'Failed to load dashboard data.');
      const status = err?.response?.status ?? err?.status;

      if (status === 401 || status === 403) {
        // Not authenticated or expired token — redirect to login
        navigate('/login', {
          replace: true,
          state: { returnTo: location.pathname },
        });
        return;
      }

      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [navigate, location.pathname]);

  // Live clock effect
  useEffect(() => {
    const updateTime = () => setCurrentDateTime(new Date().toLocaleString());
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initial dashboard load
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Refresh after navigation with state.refresh
  useEffect(() => {
    if ((location.state as any)?.refresh) {
      fetchDashboard();
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, fetchDashboard, navigate]);

  // Check for unseen admin replies
  useEffect(() => {
    const fetchUnseenReplies = async () => {
      try {
        const data = await messageApi.list(); // token handled inside service

        const unseenAdminReplies = data.filter((m: MessageDto) => {
          const hasParent =
            m.parentMessageId !== null &&
            m.parentMessageId !== undefined &&
            m.parentMessageId > 0;

          return !m.isSentByMe && m.isSeen === false && hasParent;
        });

        setHasNewReply(unseenAdminReplies.length > 0);
      } catch (err: any) {
        const status = err?.response?.status ?? err?.status;

        if (status === 401 || status === 403) {
          // If not logged in, just show no badge
          setHasNewReply(false);
          return;
        }

        console.error('Message fetch error:', err);
        setHasNewReply(false);
      }
    };

    fetchUnseenReplies();
  }, []);


  if (loading) return <>Loading dashboard...</>;
  if (error) return <>{error}</>;
  if (!dashboardData) return <>No data available.</>;

  const appts = [...(dashboardData.upcomingAppointments || [])].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
  );

  return (
  <div className = "client-background" >

    <div className="container my-5" style={{ maxWidth: 1000 }}>
      <div className="text-center mb-4">
        <h1
          className="display-4 fw-bold text-primary d-flex align-items-center justify-content-center gap-2"
          tabIndex={0}
        >
          <span role="img" aria-label="User" className="me-2" style={{ fontSize: '2.5rem' }}>👤</span>
          Client Dashboard
        </h1>
        <p className="lead text-secondary">Overview of your upcoming appointments</p>
      </div>

      {hasNewReply && (
        <div
          className="alert alert-warning d-flex justify-content-between align-items-center fs-5"
          role="alert"
          aria-live="polite"
        >
          <span className="fw-semibold" style={{ color: '#483206ff', fontSize: '1.4rem'}}>New reply from admin</span>
          <button
            className="btn btn-warning btn-lg ms-4" 
            style={{ fontSize: '1.4rem', color: '#051029ff', backgroundColor:'#e5e919ff'}}
            onClick={() => navigate('/client/messages')}
            aria-label="View reply from admin"
          >
            View Reply
          </button>
        </div>
      )}

      <div className="card shadow mb-4 client-card-gradient" aria-label="Welcome panel">
        <div className="card-body d-flex align-items-center gap-3">
          <h2 className="h3 text-very-dark mb-1">
            Welcome, {dashboardData.username || 'Client'} 
          </h2>
          <span className="ms-auto d-flex align-items-center fs-5">
            <span role="img" aria-label="Clock" className="me-2" style={{ fontSize: '1.7rem' }}>🕒</span>
            <span className="fw-semibold">{currentDateTime}</span>
          </span>
        </div>
      </div>

      <div className="card shadow mb-4 client-card-gradient" aria-label="Upcoming appointments">
        <div className="card-body">
          <h3 className="h4 fw-semibold mb-3">Upcoming Appointments</h3>

          {appts.length === 0 ? (
            <p className="text-secondary fs-5">No upcoming appointments.</p>
          ) : (
            <div className="table-responsive table-readable">
              <table className="table table-bordered table-hover align-middle table-auto">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Time</th>
                    <th scope="col">Task</th>
                    <th scope="col">Location</th>
                    <th scope="col">Comment</th>
                  </tr>
                </thead>
                <tbody>
                  {appts.map(appt => {
                    const today = isToday(appt.dateTime);
                    return (
                      <tr
                        key={appt.appointmentId}
                        className={today ? 'table-warning' : undefined}
                        aria-label={today ? 'Appointment scheduled for today' : undefined}
                        style={today ? { fontWeight: 600 } : undefined}
                      >
                        <td className="text-nowrap">
                          {formatDate(appt.dateTime)}{' '}
                          {today && <span className="badge bg-warning text-dark ms-1">Today</span>}
                        </td>
                        <td className="text-nowrap">{formatTime(appt.dateTime)}</td>
                        <td>{appt.task}</td>
                        <td>{appt.location ?? '-'}</td>
                        <td>{appt.comment ?? '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card shadow mb-4 client-card-gradient" aria-label="Quick actions" >
        <div className="card-body">
          <h4 className="h5 text-center fw-semibold mb-4">Quick Actions</h4>
          <div className="d-flex flex-column flex-md-row justify-content-center gap-3">
            <button
              className="btn btn-primary btn-lg" style={{ color: '#212b04ff', backgroundColor:'#42b373ff',fontSize: '1.4rem', padding:'0.9rem 1.5rem' }}
              onClick={() => navigate('/client/create-appointment')}
              aria-label="Create appointment"
            >
              📅 Create Appointment
            </button>
            <button
              className="btn btn-success btn-lg" style={{ color: '#26125cff', backgroundColor:'#ce72b8ff',fontSize: '1.4rem', padding:'0.9rem 1.5rem' }}
              onClick={() => navigate('/client/allappointments')}
              aria-label="View all appointments"
            >
              📋 All Appointments
            </button>
            <button
              className="btn btn-info btn-lg" style={{ color: '#1b0f48ff', backgroundColor:'#c18025ff',fontSize: '1.4rem', padding:'0.9rem 1.5rem' }}
              onClick={() => navigate('/profile')}
              aria-label="View profile"
            >
              👤 Profile
            </button>
            <button
              className="btn btn-warning btn-lg" style={{ color: '#3f0d1bff', backgroundColor:'#e5e919ff',fontSize: '1.4rem', padding:'0.9rem 1.5rem' }}
              onClick={() => navigate('/client/messages')}
              aria-label="View messages"
            >
              💬 Messages
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};

export default ClientDashboard;
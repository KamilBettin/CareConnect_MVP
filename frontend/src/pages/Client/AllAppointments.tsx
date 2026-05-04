import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { appointmentApi, getAxiosErrorMessage } from '../../services/api';
import type { Appointment, Filter } from '../../services/types';

const pageSizeOptions = [5, 10, 20];

const isToday = (isoString: string) => {
  const d = new Date(isoString);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const AllAppointments: React.FC = () => {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [hideExpired, setHideExpired] = useState(false);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showDetail, setShowDetail] = useState(false);
  const [detailAppointment, setDetailAppointment] = useState<Appointment | null>(null);

  const fetchAllAppointments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await appointmentApi.listAll(hideExpired);
      setAppointments(data ?? []);
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'Failed to load appointments.'));
    } finally {
      setLoading(false);
    }
  }, [hideExpired]);

  useEffect(() => {
    void fetchAllAppointments();
  }, [fetchAllAppointments]);

  const now = useMemo(() => Date.now(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    let result = appointments.filter((a) => {
      const t = new Date(a.dateTime).getTime();

      const matchesFilter =
        filter === 'all' ? true : filter === 'upcoming' ? t >= now : t < now;

      const matchesQuery =
        q.length === 0 ||
        a.task?.toLowerCase().includes(q) ||
        (a.comment?.toLowerCase().includes(q) ?? false) ||
        (a.location?.toLowerCase().includes(q) ?? false) ||
        (a.caregiverName?.toLowerCase().includes(q) ?? false);

      return matchesFilter && matchesQuery;
    });

    result = result.sort(
      (a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()
    );

    return result;
    }, [appointments, filter, query, now]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  // Derived pagination labels
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  // Reset to first page when filters change
  useEffect(() => {
    setPage(1);
  }, [filter, query, hideExpired, pageSize]);

  // Detail helpers
  const openDetail = (appt: Appointment) => {
    setDetailAppointment(appt);
    setShowDetail(true);
  };

  const closeDetail = () => {
    setShowDetail(false);
    setDetailAppointment(null);
  };

  // Delete handler
  const handleDelete = async (appointmentId: number) => {
    const appt = appointments.find(a => a.appointmentId === appointmentId);
    const when = appt ? new Date(appt.dateTime).toLocaleString() : '';

    const confirmed = window.confirm(
      `Are you sure you want to delete this appointment${when ? ` on ${when}` : ''}?`
    );
    if (!confirmed) return;

    try {
      setLoading(true);
      await appointmentApi.deleteById(appointmentId);

      // Optimistic update to keep UI snappy
      setAppointments(prev => prev.filter(a => a.appointmentId !== appointmentId));
    } catch (err: any) {
      const status = err?.response?.status ?? err?.status;
      const msg = getAxiosErrorMessage(err, 'Failed to delete appointment.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

return (
  <div className="client-background">
    <div className="container my-5" style={{ maxWidth: 1100 }}>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between mb-4">
        <h1 className="display-5 fw-bold text-primary mb-3 mb-md-0" tabIndex={0}>
          All Appointments
        </h1>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-secondary btn-lg"
            onClick={() => navigate('/client')}
            aria-label="Back to Dashboard"
          >
            ← Back to Dashboard
          </button>
          <button
            className="btn btn-primary btn-lg"
            onClick={fetchAllAppointments}
            aria-label="Refresh appointments"
          >
            ⟳ Refresh
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="card shadow-sm mb-4 p-3 client-card-gradient">
        <div className="row g-3 align-items-center">
          <div className="col-md-3">
            <label htmlFor="filter" className="form-label fw-semibold">
              Filter:
            </label>
            <select
              id="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as Filter)}
              className="form-select form-select-lg"
              aria-label="Filter appointments"
            >
              <option value="all">All</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="search" className="form-label fw-semibold">
              Search:
            </label>
            <input
              id="search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Task, comment, location, caregiver..."
              className="form-control form-control-lg"
              aria-label="Search appointments"
            />
          </div>
          <div className="col-md-2">
            <label htmlFor="perPage" className="form-label fw-semibold">
              Per page:
            </label>
            <select
              id="perPage"
              value={pageSize}
              onChange={(e) => setPageSize(parseInt(e.target.value, 10))}
              className="form-select form-select-lg"
              aria-label="Appointments per page"
            >
              {pageSizeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3 d-flex align-items-center mt-3 mt-md-0">
            <input
              type="checkbox"
              checked={hideExpired}
              onChange={() => setHideExpired((v) => !v)}
              id="hideExpired"
              className="form-check-input me-2"
              style={{ width: 24, height: 24 }}
              aria-checked={hideExpired}
            />
            <label htmlFor="hideExpired" className="form-check-label fw-semibold fs-5">
              Hide expired (show upcoming only)
            </label>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card shadow-sm p-3 mb-4 client-card-gradient">
        {loading ? (
          <p className="text-center fs-4 text-secondary py-5">Loading appointments...</p>
        ) : error ? (
          <p className="text-center fs-4 text-danger py-5">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="text-center fs-4 text-secondary py-5">No appointments found.</p>
        ) : (
          <>
            <div className="table-responsive table-readable">
              <table className="table table-bordered table-hover align-middle fs-5 table-auto">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Task</th>
                    <th scope="col">Comment</th>
                    <th scope="col">Caregiver</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((a) => {
                    const d = new Date(a.dateTime);
                    const isExpired = d.getTime() < now;
                    const today = isToday(a.dateTime);

                    return (
                      <tr
                        key={a.appointmentId}
                        className={
                          isExpired
                            ? 'table-secondary'
                            : today
                            ? 'table-warning fw-bold'
                            : ''
                        }
                        aria-label={today ? 'Appointment scheduled for today' : undefined}
                      >
                        <td>
                          {d.toLocaleString()}
                          {today && (
                            <span className="badge bg-warning text-dark ms-2">Today</span>
                          )}
                        </td>
                        <td>{a.task}</td>
                        <td>{a.comment || ''}</td>
                        <td>{a.caregiverName || ''}</td>
                        <td>
                          <span
                            className={`badge fs-6 ${
                              isExpired ? 'bg-secondary text-dark' : 'bg-success'
                            }`}
                            aria-label={isExpired ? 'Expired' : 'Active'}
                          >
                            {isExpired ? 'Expired' : 'Active'}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-link text-primary fw-semibold"
                              onClick={() => openDetail(a)}
                              aria-label="View appointment details"
                            >
                              Detail
                            </button>
                            <button
                              className="btn btn-link text-success fw-semibold"
                              onClick={() =>
                                !isExpired &&
                                navigate(`/client/edit-appointment/${a.appointmentId}`)
                              }
                              disabled={isExpired}
                              aria-label="Edit appointment"
                              tabIndex={isExpired ? -1 : 0}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-link text-danger fw-semibold"
                              onClick={() => !isExpired && handleDelete(a.appointmentId)}
                              disabled={isExpired}
                              aria-label="Delete appointment"
                              tabIndex={isExpired ? -1 : 0}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <nav aria-label="Appointment pages" className="mt-4">
              <ul className="pagination justify-content-center fs-5">
                <li className={`page-item ${currentPage <= 1 ? 'disabled' : ''}`}>
                  <button
                    className="page-link"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    Prev
                  </button>
                </li>
                <li className="page-item disabled">
                  <span className="page-link">
                    Page {currentPage} of {totalPages}
                  </span>
                </li>
                <li className={`page-item ${currentPage >= totalPages ? 'disabled' : ''}`}>
                  <button
                    className="page-link"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    Next
                  </button>
                </li>
              </ul>
            </nav>
          </>
        )}
      </div>

      {/* Detail Modal */}
      {showDetail && detailAppointment && (
        <div
          className="modal fade show"
          style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content" style={{ fontSize: '1.25rem' }}>
              <div className="modal-header">
                <h2 className="modal-title h4 fw-bold">Appointment Details</h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={closeDetail}
                  autoFocus
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <strong>Date &amp; Time:</strong>{' '}
                  {new Date(detailAppointment.dateTime).toLocaleString()}
                </div>
                <div className="mb-2">
                  <strong>Task:</strong> {detailAppointment.task}
                </div>
                <div className="mb-2">
                  <strong>Comment:</strong> {detailAppointment.comment || '-'}
                </div>
                <div className="mb-2">
                  <strong>Location:</strong> {detailAppointment.location || '-'}
                </div>
                <div className="mb-2">
                  <strong>Caregiver:</strong> {detailAppointment.caregiverName || '-'}
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-primary btn-lg"
                  onClick={closeDetail}
                  aria-label="Close details"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  </div>
  );
};

export default AllAppointments;
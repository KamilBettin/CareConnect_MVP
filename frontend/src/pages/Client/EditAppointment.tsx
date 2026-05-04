
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { appointmentApi, getAxiosErrorMessage } from '../../services/api';
import { TASK_OPTIONS } from '../../services/types';
import axios from "axios";
import type { Appointment, Caregiver, EditGetResponse, AppointmentUpdateRequest } from '../../services/types';

const API_BASE = '/api/AppointmentApi';

// Convert ISO date string to local input format: yyyy-MM-ddTHH:mm
const toInputLocal = (iso: string) => {
  const dt = new Date(iso);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mi = String(dt.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};

// Get current date-time in local input format (rounded to minute)
const getMinDateTime = () => {
  const now = new Date();
  now.setSeconds(0, 0);
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};

// Check if a local date-time string is in the past
const isPastLocalDateTime = (local: string): boolean => {
  const d = new Date(local);
  return isNaN(d.getTime()) || d.getTime() < Date.now();
};


const EditAppointment: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<Appointment | null>(null);
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [defaultAddress, setDefaultAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [otherTask, setOtherTask] = useState('');
  const [minDateTime, setMinDateTime] = useState(getMinDateTime());

  // Keep minDateTime up to date each minute
  useEffect(() => {
    const interval = setInterval(() => setMinDateTime(getMinDateTime()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch appointment data for editing
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      setError('');
      try {
        
        const data: EditGetResponse = await appointmentApi.getEditData(parseInt(id, 10));
        const { appointment, defaultAddress, availableCaregivers } = data;

        setFormData({
          appointmentId: appointment.appointmentId,
          caregiverId: appointment.caregiverId,
          dateTime: toInputLocal(appointment.dateTime),
          task: appointment.task,
          comment: appointment.comment ?? '',
          location: appointment.location ?? '',
          useDefaultLocation: Boolean(appointment.useDefaultLocation),
        });

        setDefaultAddress(defaultAddress ?? '');
        setCaregivers(availableCaregivers ?? []);

        if (appointment.task === 'other') {
          setOtherTask(appointment.comment ?? '');
        }
      } catch (err) {
        setError(getAxiosErrorMessage(err, 'Failed to load appointment.'));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  // Memorized check for expired appointment
  const isExpired = useMemo(() => {
    return formData?.dateTime ? isPastLocalDateTime(formData.dateTime) : false;
  }, [formData]);

  // Handle input changes for form fields
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData(prev => {
      if (!prev) return prev;
      if (type === 'checkbox' && e.target instanceof HTMLInputElement) {
        return { ...prev, [name]: e.target.checked };
      }
      if (name === 'caregiverId') {
        return { ...prev, caregiverId: parseInt(value, 10) || 0 };
      }
      if (name === 'dateTime') {
        if (value < minDateTime) return prev;
      }
      return { ...prev, [name]: value };
    });
  };

  // Handle task selection (dropdown)
  const handleTaskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData(prev => (prev ? { ...prev, task: value } : prev));
    // Reset otherTask if user selects something other than "other"
    if (value !== 'other') setOtherTask('');
  };

  // Handle custom task input when "other" is selected
  const handleOtherTaskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setOtherTask(v);
    setFormData(prev => (prev ? { ...prev, task: 'other' } : prev));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!formData || !id) return;

    // Date/time validation
    if (!formData.dateTime || formData.dateTime < minDateTime) {
      setError('Please choose a future date and time.');
      return;
    }
    if (isExpired) {
      setError('Cannot edit an expired appointment.');
      return;
    }
    // Caregiver
    if (!formData.caregiverId) {
      setError('Please select a caregiver.');
      return;
    }
    // Task
    if (!formData.task) {
      setError('Please select a task.');
      return;
    }
    if (formData.task === 'other' && !otherTask.trim()) {
      setError('Please specify the task.');
      return;
    }
    // Location rules
    if (!formData.useDefaultLocation && !formData.location?.trim()) {
      setError('Please enter an address or turn on "Use default location".');
      return;
    }
    if (formData.useDefaultLocation && !defaultAddress?.trim()) {
      setError('Your profile has no default address. Enter a location or update your profile address.');
      return;
    }

    setSaving(true);

    try {
      const numericId = Number(id);
      if (Number.isNaN(numericId)) {
        setError('Invalid appointment id.');
        return;
      }

      const payload: AppointmentUpdateRequest = {
        ...formData,
        task: formData.task === 'other' ? otherTask : formData.task,
        location: formData.useDefaultLocation
          ? defaultAddress
          : formData.location ?? '',
        // Normalize nullable fields to string | null (no undefined)
        comment: formData.comment ?? null,
      };

      const params = formData.task === 'other' ? { otherTask } : undefined;

      await appointmentApi.update(numericId, payload, params);

      setSuccess('Appointment updated successfully!');
      setTimeout(() => navigate('/client', { state: { refresh: true } }), 900);
    } catch (err: any) {
      const message =
        typeof err?.response?.data === 'string'
          ? err.response.data
          : err?.response?.data?.title || 'Failed to update appointment.';
      setError(message);

      // Optional: redirect to login on auth errors
      const status = err?.response?.status ?? err?.status;
      if (status === 401 || status === 403) {
        navigate('/login', { replace: true, state: { returnTo: '/client' } });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center mt-5 fs-4 text-secondary">Loading appointment...</div>;
  if (error) return <div className="text-center mt-5 fs-4 text-danger">{error}</div>;
  if (!formData) return <div className="text-center mt-5 fs-4 text-secondary">No appointment found.</div>;

  return (
    <div className="container my-5" style={{ maxWidth: 720 }}>
      <div className="card shadow-sm">
        <div className="card-body">
          <h3 className="h2 fw-bold text-primary mb-4">Edit Appointment</h3>

          {isExpired && (
            <div className="alert alert-danger fs-6" role="alert">
              This appointment is expired and cannot be edited.
            </div>
          )}
          {error && (
            <div className="alert alert-danger fs-6" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success fs-6" role="alert">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Date & Time */}
            <div className="mb-4">
              <label htmlFor="dateTime" className="form-label fw-semibold fs-5">
                Date &amp; Time
              </label>
              <input
                id="dateTime"
                type="datetime-local"
                name="dateTime"
                value={formData.dateTime}
                onChange={handleChange}
                required
                min={minDateTime}
                className="form-control form-control-lg"
                disabled={isExpired}
                aria-describedby="dateHelp"
              />
              <div id="dateHelp" className="form-text">
                Please select a time in the future.
              </div>
            </div>

            {/* Caregiver */}
            <div className="mb-4">
              <label htmlFor="caregiverId" className="form-label fw-semibold fs-5">
                Caregiver
              </label>
              <select
                id="caregiverId"
                name="caregiverId"
                value={formData.caregiverId ? String(formData.caregiverId) : ''}
                onChange={handleChange}
                required
                className={`form-select form-select-lg ${!formData.caregiverId ? 'is-invalid' : ''}`}
                disabled={isExpired}
                aria-invalid={!formData.caregiverId}
              >
                <option value="">Select caregiver</option>
                {caregivers.map((c) => (
                  <option key={c.caregiverId} value={c.caregiverId}>
                    {c.fullName}
                  </option>
                ))}
              </select>
              {!formData.caregiverId && (
                <div className="invalid-feedback d-block">Please select a caregiver.</div>
              )}
            </div>

            {/* Task */}
            <fieldset className="mb-4">
              <legend className="col-form-label pt-0 fw-semibold fs-5">Task</legend>
              <div className="ms-1">
                {TASK_OPTIONS.map((option) => (
                  <div className="form-check mb-2" key={option}>
                    <input
                      className="form-check-input"
                      type="radio"
                      name="task"
                      id={`task_${option}`}
                      value={option}
                      checked={formData.task === option}
                      onChange={handleTaskChange}
                      disabled={isExpired}
                    />
                    <label className="form-check-label fs-5" htmlFor={`task_${option}`}>
                      {option === 'other'
                        ? 'Other:'
                        : option.charAt(0).toUpperCase() + option.slice(1)}
                    </label>
                    {option === 'other' && formData.task === 'other' && (
                      <input
                        type="text"
                        className={`form-control form-control-lg mt-2 ${!otherTask.trim() ? 'is-invalid' : ''}`}
                        value={otherTask}
                        onChange={handleOtherTaskChange}
                        placeholder="Please specify"
                        aria-label="Specify other task"
                        disabled={isExpired}
                      />
                    )}
                  </div>
                ))}
              </div>
              {formData.task === 'other' && !otherTask.trim() && (
                <div className="form-text text-danger">Please specify the task.</div>
              )}
              {!formData.task && (
                <div className="form-text text-danger">Please select a task.</div>
              )}
            </fieldset>

            {/* Comment */}
            <div className="mb-4">
              <label htmlFor="comment" className="form-label fw-semibold fs-5">
                Comment
              </label>
              <textarea
                id="comment"
                name="comment"
                value={formData.comment??""}
                onChange={handleChange}
                className="form-control form-control-lg"
                rows={3}
                disabled={isExpired}
              />
            </div>

            {/* Use default location */}
            <div className="form-check form-switch mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                role="switch"
                id="useDefaultLocation"
                name="useDefaultLocation"
                checked={formData.useDefaultLocation}
                onChange={handleChange}
                disabled={isExpired}
              />
              <label className="form-check-label fw-semibold fs-5" htmlFor="useDefaultLocation">
                Use default location
              </label>
            </div>

            {/* Location */}
            <div className="mb-4">
              <label htmlFor="location" className="form-label fw-semibold fs-5">
                Location
              </label>
              <input
                id="location"
                type="text"
                name="location"
                value={formData.useDefaultLocation ? defaultAddress : formData.location ??""}
                onChange={handleChange}
                className="form-control form-control-lg"
                disabled={formData.useDefaultLocation || isExpired}
                placeholder={formData.useDefaultLocation ? 'Using default address' : 'Enter location'}
              />
              <div className="form-text">
                {formData.useDefaultLocation
                  ? 'Default address will be used.'
                  : 'You can enter a custom address.'}
              </div>
            </div>

            {/* Actions */}
            <div className="d-flex flex-column flex-md-row gap-3 mt-4">
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={
                  isExpired ||
                  saving ||
                  !formData.caregiverId ||
                  !formData.dateTime ||
                  (formData.task === 'other' && !otherTask.trim())
                }
                aria-label="Update appointment"
              >
                {saving ? 'Saving…' : 'Update Appointment'}
              </button>

              <button
                type="button"
                onClick={() => navigate('/client')}
                className="btn btn-outline-secondary btn-lg"
                aria-label="Back to dashboard"
              >
                Back to Dashboard
              </button>

              <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn btn-link btn-lg"
                aria-label="Cancel"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditAppointment;
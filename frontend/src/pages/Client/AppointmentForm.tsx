import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { appointmentApi, userApi, getAxiosErrorMessage } from '../../services/api';
import type {
  Caregiver,
  AppointmentCreateRequest,
  AppointmentUpdateRequest,
} from '../../services/types';
import {
  TASK_OPTIONS,
  nowRoundedTo5MinInputLocal,
  isPastInputOrISO,
  toISOFromInputLocal,
} from '../../services/types';


const AppointmentForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);

  // Helper: accept input-local or ISO and return ISO
  const toISOFromInputOrISO = (v: string) => {
    // If it already looks like ISO with timezone, return as-is
    if (v.includes('Z') || v.includes('+')) return v;
    // Otherwise convert from input-local
    return toISOFromInputLocal(v);
  };

  // State
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [loading, setLoading] = useState(true);
  const [caregiverLoadError, setCaregiverLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');

  const [formData, setFormData] = useState({
    caregiverId: 0,
    dateTime: '', // input-local format yyyy-MM-ddTHH:mm
    task: '',
    comment: '',
    location: '',
    useDefaultLocation: true,
  });


  const [otherTask, setOtherTask] = useState('');
  const minDateTime = useMemo(nowRoundedTo5MinInputLocal, []);

  // Load available caregivers for selected datetime
  const loadCaregivers = useCallback(async (inputLocal: string) => {
    try {
      setLoading(true);
      setCaregiverLoadError('');
      const list = await appointmentApi.getAvailableCaregivers({
        dateTime: toISOFromInputLocal(inputLocal),
      });

      setCaregivers(list || []);

      // Reset caregiver if current selection is not available
      setFormData((prev) => {
        if (!list?.some((c) => c.caregiverId === prev.caregiverId)) {
          return { ...prev, caregiverId: 0 };
        }
        return prev;
      });
    } catch (err) {
      setCaregivers([]);
      setCaregiverLoadError(
        getAxiosErrorMessage(err, 'Failed to load caregivers.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

    // Trigger caregivers load when datetime changes
    useEffect(() => {
    const isValidDateTime = formData.dateTime && !isPastInputOrISO(formData.dateTime);

    if (isValidDateTime) {
      loadCaregivers(formData.dateTime);
    } else {
      setCaregivers([]);
    }
  }, [formData.dateTime, loadCaregivers]);

  useEffect(() => {
  let isCancelled = false;

  const fetchDefaultAddress = async () => {
    try {
      
      const profile = await userApi.getMyProfile();

      if (!isCancelled) {
        // TS shape: UserProfileDto { address: string }
        setDefaultAddress(profile?.address || '');
      }
    } catch {
      if (!isCancelled) {
        setDefaultAddress('');
      }
    }
  };

  fetchDefaultAddress();
  return () => {
    isCancelled = true;
  };
}, []);

  // Unified field change handler
  const onFieldChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const t = e.target;

    // Checkbox path
    if (t instanceof HTMLInputElement && t.type === 'checkbox') {
      const { name, checked } = t;
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    const { name, value } = t;

    if (name === 'dateTime') {
      const corrected = isPastInputOrISO(value) ? minDateTime : value;
      setFormData((prev) => ({ ...prev, dateTime: corrected }));
      return;
    }

    if (name === 'caregiverId') {
      setFormData((prev) => ({
        ...prev,
        caregiverId: parseInt(value, 10) || 0,
      }));
      return;
    }

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'task' && value !== 'other') setOtherTask('');
      return next;
    });
  };

  const onTaskRadio = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setFormData((prev) => ({ ...prev, task: value }));
    if (value !== 'other') setOtherTask('');
  };

  const onOtherTask = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setOtherTask(value);
    setFormData((prev) => ({ ...prev, task: 'other' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSuccess('');

    // Client-side validation
    if (!formData.dateTime || isPastInputOrISO(formData.dateTime)) {
      setError('Please choose a future date and time.');
      return;
    }
    if (!formData.caregiverId) {
      setError('Please select an available caregiver.');
      return;
    }
    if (!formData.task || (formData.task === 'other' && !otherTask.trim())) {
      setError('Please select a task (and specify if Other).');
      return;
    }
    // Require a custom address when default is OFF
    if (!formData.useDefaultLocation && !formData.location.trim()) {
      setError('Please enter an address or turn on "Use default address".');
      return;
    }
    // Optional: block if default selected but profile has no address
    if (formData.useDefaultLocation && !defaultAddress) {
      setError(
        'Your profile has no default address. Enter a location or update your profile address.'
      );
      return;
    }

    try {
      setSubmitting(true);

      // Build payloads in camelCase to match TS interfaces
      const payloadBase: AppointmentCreateRequest = {
        caregiverId: formData.caregiverId,
        dateTime: toISOFromInputOrISO(formData.dateTime),
        task: formData.task === 'other' ? 'Other' : formData.task,
        comment: formData.comment?.trim() || null,
        useDefaultLocation: formData.useDefaultLocation,
        location: formData.useDefaultLocation
          ? null
          : formData.location?.trim() || null,
      };

      if (isEditMode && id) {
        // include appointmentId to satisfy controller's id == model.AppointmentId check
        const payloadUpdate: AppointmentUpdateRequest = {
          ...payloadBase,
          appointmentId: Number(id),
        };

        await appointmentApi.update(
          Number(id),
          payloadUpdate,
          payloadBase.task === 'Other' && otherTask.trim()
            ? { otherTask: otherTask.trim() }
            : undefined
        );

        setSuccess('Appointment updated successfully!');
      } else {
        await appointmentApi.create(
          payloadBase,
          payloadBase.task === 'Other' && otherTask.trim()
            ? { otherTask: otherTask.trim() }
            : undefined
        );

        setSuccess('Appointment created successfully!');
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        navigate('/client', { replace: true, state: { refresh: true } });
      }, 1200);
    } catch (err) {
      setError(
        getAxiosErrorMessage(
          err,
          isEditMode
            ? 'Failed to update appointment.'
            : 'Failed to create appointment.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const noCaregivers =
    !loading &&
    caregivers.length === 0 &&
    !isPastInputOrISO(formData.dateTime);

  return (
  <div className="client-background text-size">  
    <div className="container my-5" style={{ maxWidth: 720 }}>
      <h2>{isEditMode ? 'Edit Appointment' : 'Create Appointment'}</h2>
    
      <button
        
        className="btn btn-primary btn-lg p-2 my-3"
        onClick={() => navigate('/client')}
        aria-label="Back to Dashboard"
      >
        ← Back to Dashboard
      </button>
      
      

      <div className="card shadow-sm p-4 client-card-gradient">
        {error && <div className="alert alert-danger fs-5">{error}</div>}
        {success && (
          <div className="alert alert-success fs-5">
            {success} Redirecting…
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
              onChange={onFieldChange}
              required
              min={minDateTime}
              className="form-control form-control-lg"
            />
            {/* Show message only if dateTime is empty */}
            {(!formData.dateTime || isPastInputOrISO(formData.dateTime)) && (
            <div id="dateHelp" className="form-text text-danger">
              Please select date & time.
            </div>
            )}

       
          </div>

          {/* Caregiver */}
          <div className="mb-4">
            <label
              htmlFor="caregiverId"
              className="form-label fw-semibold fs-5"
            >
              Caregiver
            </label>
            <select
              id="caregiverId"
              name="caregiverId"
              value={formData.caregiverId ? String(formData.caregiverId) : ''}
              onChange={onFieldChange}
              required
              className={`form-select form-select-lg ${
                !formData.caregiverId ? 'is-invalid' : ''
              }`}
              aria-invalid={!formData.caregiverId}
            >
              <option value="">
                {loading ? 'Loading caregivers...' : 'Select caregiver'}
              </option>
              {caregivers.map((c) => (
                <option key={c.caregiverId} value={c.caregiverId}>
                  {c.fullName}
                </option>
              ))}
            </select>
            {!formData.caregiverId && (
              <div className="invalid-feedback d-block">
                Please select a caregiver.
              </div>
            )}
            {noCaregivers && (
              <div className="form-text text-warning">
                No caregivers are available at the selected time. Please choose
                a different time.
              </div>
            )}
            {caregiverLoadError && (
              <div className="form-text text-danger">
                {caregiverLoadError}
              </div>
            )}
          </div>

          {/* Task */}
          <fieldset className="mb-4">
            <legend className="col-form-label pt-0 fw-semibold fs-5">
              Task
            </legend>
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
                    onChange={onTaskRadio}
                  />
                  <label
                    className="form-check-label fs-5"
                    htmlFor={`task_${option}`}
                  >
                    {option === 'other'
                      ? 'Other:'
                      : option.charAt(0).toUpperCase() + option.slice(1)}
                  </label>

                  {option === 'other' && formData.task === 'other' && (
                    <input
                      type="text"
                      className={`form-control form-control-lg mt-2 ${
                        !otherTask.trim() ? 'is-invalid' : ''
                      }`}
                      placeholder="Please specify the task"
                      value={otherTask}
                      onChange={onOtherTask}
                      aria-label="Specify other task"
                      aria-invalid={!otherTask.trim()}
                    />
                  )}
                </div>
              ))}
            </div>
            {!formData.task && (
              <div className="form-text text-danger">Please select a task.</div>
            )}
            {formData.task === 'other' && !otherTask.trim() && (
              <div className="form-text text-danger">Please specify the task.</div>
            )}
          </fieldset>

          {/* Comment */}
          <div className="mb-4">
            <label htmlFor="comment" className="form-label fw-semibold fs-5">
              Comment (optional)
            </label>
            <textarea
              id="comment"
              name="comment"
              className="form-control form-control-lg"
              rows={3}
              value={formData.comment}
              onChange={onFieldChange}
            />
          </div>

          {/* Location */}
          <div className="mb-4">
            <div className="form-check form-switch mb-2">
              <input
                className="form-check-input"
                type="checkbox"
                role="switch"
                id="useDefaultLocation"
                name="useDefaultLocation"
                checked={formData.useDefaultLocation}
                onChange={onFieldChange}
              />
              <label
                className="form-check-label fs-5"
                htmlFor="useDefaultLocation"
              >
                {formData.useDefaultLocation ? `Use default address (${defaultAddress})`: `Use entered address${formData.location ? ` (${formData.location})` : ''}`}
              </label>
            </div>

            {!formData.useDefaultLocation && (
              <>
                <label
                  htmlFor="location"
                  className="form-label fw-semibold fs-5"
                >
                  Location
                </label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  className="form-control form-control-lg"
                  value={formData.location}
                  onChange={onFieldChange}
                  placeholder="Enter address"
                  required
                />
              </>
            )}
          </div>

          {/* Actions */}
          <div className="d-flex gap-3">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                ? 'Save Changes'
                : 'Create Appointment'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-lg w-80"
              onClick={() => navigate('/client')}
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

export default AppointmentForm;

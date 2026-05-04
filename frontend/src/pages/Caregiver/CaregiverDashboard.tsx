import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import WelcomeBanner from "../../components/Caregiver/WelcomeBanner";
import AppointmentTable from "../../components/Appointment/AppointmentTable";
import AvailabilitySummaryTable from "../../components/Caregiver/AvailabilitySummaryTable";
import { caregiverDashboardApi, getAxiosErrorMessage } from "@/services/api";

import type { CaregiverDashboardData } from "../../services/types";

const CaregiverDashboard: React.FC = () => {
  const [data, setData] = useState<CaregiverDashboardData>({
    caregiver: null,
    upcomingAppointments: [],
    availabilitySlots: [],
    statusMessage: "",
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [taskFilter, setTaskFilter] = useState(searchParams.get("task") || "");
  const navigate = useNavigate();

  // Inline feedback state
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setWarningMessage("Please log in as a caregiver.");
        return;
      }

      const response = await caregiverDashboardApi.getDashboard(token);

      const filteredAppointments = taskFilter
        ? response.upcomingAppointments.filter((appt) =>
            appt.task?.toLowerCase().includes(taskFilter.toLowerCase())
          )
        : response.upcomingAppointments;

      setData({
        ...response,
        upcomingAppointments: filteredAppointments,
      });

      setWarningMessage(null);
      setErrorMessage(null);
    } catch (err) {
      console.error("Caregiver dashboard fetch error:", err);
      setErrorMessage(getAxiosErrorMessage(err, "Failed to fetch dashboard data."));

      if ((err as any)?.response?.status === 401) {
        navigate("/login");
      }
    }
  }, [taskFilter, navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ task: taskFilter });
  };

  // Compute upcoming slots once before return
  const today = new Date();
  today.setHours(0, 0, 0, 0); // reset to midnight

  const upcomingSlots = data.availabilitySlots.filter((slot) => {
    const slotDate = new Date(slot.startTime);
    slotDate.setHours(0, 0, 0, 0); // normalize to midnight
    return slotDate >= today;
  });

  return (
    <div className="container mt-4 animate__animated animate__fadeIn">
      {/* Inline feedback messages */}
      {warningMessage && (
        <div className="alert alert-caregiver-warning shadow-sm rounded mb-3">
          {warningMessage}
        </div>
      )}
      {errorMessage && (
        <div className="alert alert-caregiver-error shadow-sm rounded mb-3">
          {errorMessage}
        </div>
      )}

      {/* Welcome Banner */}
      <WelcomeBanner caregiverName={data.caregiver?.fullName ?? "Caregiver"} />

      {/* Upcoming Appointments Section */}
      <div className="card card-caregiver mb-4">
        <div className="card-body">
          <h4 className="caregiver-heading mb-3">Upcoming Appointments</h4>

          <form onSubmit={handleFilterSubmit} className="mb-3">
            <div className="d-flex gap-2">
              <input
                type="text"
                name="task"
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value)}
                placeholder="Filter by task"
                className="form-control input-caregiver"
                aria-label="Filter by task"
              />
              <button type="submit" className="btn btn-primary-caregiver">
                Filter
              </button>
            </div>
          </form>

          <AppointmentTable appointments={data.upcomingAppointments} />
        </div>
      </div>

      {/* Availability Section */}
      <div className="card card-caregiver mb-4">
        <div className="card-body">
          <h4 className="caregiver-heading mb-3">Your Availability</h4>

          {/* Pass only upcoming slots to the table */}
          <AvailabilitySummaryTable slots={upcomingSlots} />

          <div className="mt-4 d-flex gap-2">
            <Link to="/caregiver/availability" className="btn btn-primary-caregiver">
              Manage Availability
            </Link>
            <Link to="/caregiver/calendar" className="btn btn-secondary-caregiver">
              View Calendar
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaregiverDashboard;

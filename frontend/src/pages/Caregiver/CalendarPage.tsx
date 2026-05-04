import { useEffect, useState } from "react";
import CalendarHeader from "../../components/Caregiver/CalendarHeader";
import CalendarToggle from "../../components/Caregiver/CalendarToggle";
import CalendarTable from "../../components/Caregiver/CalendarTable";
import { Link } from "react-router-dom";
import { caregiverDashboardApi } from "../../services/api";
import type { Appointment, AvailabilitySlot } from "../../services/types";

export default function CalendarPage() {
  const [caregiverName, setCaregiverName] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [showPast, setShowPast] = useState(true);
  const [filterType, setFilterType] = useState<"all" | "appointments" | "slots">("all");

  // Date range filter
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  useEffect(() => {
    const fetchCalendar = async () => {
      try {
        const token = localStorage.getItem("token") || "";
        const data = await caregiverDashboardApi.getCalendar(token);

        setCaregiverName(data.caregiverName);

        // Map API response into full Appointment type
        const mappedAppointments: Appointment[] = data.appointments.map((a: any) => ({
          appointmentId: a.appointmentId,
          dateTime: a.dateTime,
          task: a.task,
          clientName: a.clientName ?? "Unknown client",
          caregiverId: a.caregiverId ?? 0,
          clientId: a.clientId ?? 0,
          createdAt: a.createdAt ?? new Date().toISOString(),
          location: a.location ?? "Unknown",
          resolvedLocation: a.resolvedLocation ?? "Unknown",
        }));

        setAppointments(mappedAppointments);
        setAvailabilitySlots(data.availabilitySlots);
      } catch (err: any) {
        console.error("Failed to load calendar", err);
        alert(err.response?.data?.message || "Failed to load calendar.");
      }
    };

    fetchCalendar();
  }, []);

  const now = new Date();
  const upcomingAppointments = appointments.filter(a => new Date(a.dateTime) >= now).length;
  const upcomingSlots = availabilitySlots.filter(s => new Date(s.endTime) >= now).length;

  // Preset helpers
  const setThisWeek = () => {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);
    start.setDate(today.getDate() - today.getDay() + 1);
    start.setHours(0, 0, 0, 0);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    setStartDate(start.toISOString().slice(0, 10));
    setEndDate(end.toISOString().slice(0, 10));
  };

  const setThisMonth = () => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    setStartDate(start.toISOString().slice(0, 10));
    setEndDate(end.toISOString().slice(0, 10));
  };

  const clearRange = () => {
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="container mt-4 animate__animated animate__fadeIn">
      <CalendarHeader caregiverName={caregiverName} />

      {/* Dashboard summary */}
      <div className="row mb-4">
        <div className="col-md-6">
          <button
            className="card card-caregiver text-center w-100"
            onClick={() => setFilterType("appointments")}
          >
            <div className="card-body">
              <h5 className="caregiver-heading">📅 Upcoming Appointments</h5>
              <p className="card-summary-primary">{upcomingAppointments}</p>
            </div>
          </button>
        </div>
        <div className="col-md-6">
          <button
            className="card card-caregiver text-center w-100"
            onClick={() => setFilterType("slots")}
          >
            <div className="card-body">
              <h5 className="caregiver-heading">🕒 Upcoming Availability Slots</h5>
              <p className="card-summary-secondary">{upcomingSlots}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Filter toggle + date range */}
      <div className="mb-3">
        <label htmlFor="filterType" className="me-2 fw-bold">Show:</label>
        <select
          id="filterType"
          className="form-select input-caregiver w-auto d-inline-block me-3"
          value={filterType}
          onChange={e => setFilterType(e.target.value as "all" | "appointments" | "slots")}
          aria-label="Filter calendar entries"
        >
          <option value="all">All</option>
          <option value="appointments">Appointments Only</option>
          <option value="slots">Availability Slots Only</option>
        </select>

        {/* Preset buttons */}
        <button className="btn btn-primary-caregiver me-2" onClick={setThisWeek}>
          This Week
        </button>
        <button className="btn btn-secondary-caregiver me-2" onClick={setThisMonth}>
          This Month
        </button>
        <button className="btn btn-accent-caregiver me-3" onClick={clearRange}>
          Clear Range
        </button>

        {/* Manual date range inputs */}
        <label htmlFor="startDate" className="me-2 fw-bold">From:</label>
        <input
          id="startDate"
          type="date"
          value={startDate}
          onChange={e => setStartDate(e.target.value)}
          className="form-control input-caregiver d-inline-block w-auto me-3"
          aria-label="Start date"
        />
        <label htmlFor="endDate" className="me-2 fw-bold">To:</label>
        <input
          id="endDate"
          type="date"
          value={endDate}
          onChange={e => setEndDate(e.target.value)}
          className="form-control input-caregiver d-inline-block w-auto"
          aria-label="End date"
        />
      </div>

      {/* Active filter badges */}
      <div className="mb-3">
        <span className="badge badge-primary-caregiver me-2">Filter: {filterType}</span>
        {startDate && endDate && (
          <span className="badge badge-secondary-caregiver me-2">
            Range: {startDate} → {endDate}
          </span>
        )}
        {!startDate && !endDate && (
          <span className="badge badge-accent-caregiver">Range: All Dates</span>
        )}
        <span className={`badge ${showPast ? "badge-success-caregiver" : "badge-muted-caregiver"} me-2`}>
          {showPast ? "Showing Past + Upcoming" : "Upcoming Only"}
        </span>
      </div>

      {appointments.length === 0 && availabilitySlots.length === 0 ? (
        <p className="text-muted-custom">No calendar entries found for this caregiver.</p>
      ) : (
        <>
          <CalendarToggle showPast={showPast} setShowPast={setShowPast} />
          <CalendarTable
            appointments={appointments}
            availabilitySlots={availabilitySlots}
            showPast={showPast}
            filterType={filterType}
            startDate={startDate}
            endDate={endDate}
          />
        </>
      )}

      {/* Navigation buttons */}
      <div className="mt-3 d-flex gap-2">
        <Link to="/caregiver/dashboard" className="btn btn-primary-caregiver">
          Go to Dashboard
        </Link>
        <Link to="/caregiver/availability" className="btn btn-secondary-caregiver">
          Manage Availability
        </Link>
      </div>
    </div>
  );
}

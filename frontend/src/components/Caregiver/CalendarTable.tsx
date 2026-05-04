import type { Appointment, AvailabilitySlot } from "../../services/types";

interface Props {
  appointments: Appointment[];
  availabilitySlots: AvailabilitySlot[];
  showPast: boolean;
  filterType: "all" | "appointments" | "slots";
  startDate: string;
  endDate: string;
}

export default function CalendarTable({
  appointments,
  availabilitySlots,
  showPast,
  filterType,
  startDate,
  endDate,
}: Props) {
  const now = new Date();

  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  const inRange = (date: Date) => {
    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
  };

  const filteredAppointments = appointments.filter(appt => {
    const date = new Date(appt.dateTime);
    const isPast = date < now;
    return (showPast || !isPast) && inRange(date);
  });

  const filteredSlots = availabilitySlots.filter(slot => {
    const startTime = new Date(slot.startTime);
    const endTime = new Date(slot.endTime);
    const isPast = endTime < now;
    return (showPast || !isPast) && inRange(startTime);
  });

  return (
    <>
      {/* Legend */}
      <div className="mb-3">
        <span className="me-3">
          📅 <span className="badge badge-status-appointment-upcoming">Appointment (Upcoming)</span>
        </span>
        <span className="me-3">
          🕒 <span className="badge badge-status-availability-upcoming">Availability (Upcoming)</span>
        </span>
        <span className="me-3">
          <span className="badge badge-status-past">Past Entries</span>
        </span>
      </div>

      <table className="table table-caregiver table-hover">
        <thead>
          <tr>
            <th>Date / Time</th>
            <th>Status</th>
            <th>Type</th>
            <th>Task / Notes</th>
            <th>Client Name</th>
            <th>Location</th>
          </tr>
        </thead>
        <tbody>
          {/* Appointments */}
          {(filterType === "all" || filterType === "appointments") &&
            filteredAppointments.map((appt, index) => {
              const date = new Date(appt.dateTime);
              const isPast = date < now;
              const badge = isPast ? "Past" : "Upcoming";

              const formattedDate = date.toLocaleString("nb-NO", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <tr key={`appt-${index}`}>
                  <td>{formattedDate}</td>
                  <td>
                    <span
                      className={
                        isPast
                          ? "badge badge-status-past"
                          : "badge badge-status-appointment-upcoming"
                      }
                    >
                      {badge}
                    </span>
                  </td>
                  <td>📅 Appointment</td>
                  <td>{appt.task ?? "No task specified"}</td>
                  <td>{appt.clientName ?? "Unknown client"}</td>
                  <td>
                    {appt.resolvedLocation ? (
                      <span className="location-cell" title={appt.resolvedLocation}>
                        <i className="bi bi-geo-alt-fill icon-primary me-1"></i>
                        <span className="location-text">{appt.resolvedLocation}</span>
                      </span>
                    ) : (
                      <span className="badge badge-warning-caregiver">No location available</span>
                    )}
                  </td>
                </tr>
              );
            })}

          {/* Availability Slots */}
          {(filterType === "all" || filterType === "slots") &&
            filteredSlots.map((slot, index) => {
              const startTime = new Date(slot.startTime);
              const endTime = new Date(slot.endTime);
              const isPast = endTime < now;
              const badge = isPast ? "Past" : "Upcoming";

              const formattedStart = startTime.toLocaleString("nb-NO", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              const formattedEnd = endTime.toLocaleString("nb-NO", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <tr key={`slot-${index}`}>
                  <td>{`${formattedStart} - ${formattedEnd}`}</td>
                  <td>
                    <span
                      className={
                        isPast
                          ? "badge badge-status-past"
                          : "badge badge-status-availability-upcoming"
                      }
                    >
                      {badge}
                    </span>
                  </td>
                  <td>🕒 Availability</td>
                  <td>{slot.notes ?? "No notes"}</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </>
  );
}

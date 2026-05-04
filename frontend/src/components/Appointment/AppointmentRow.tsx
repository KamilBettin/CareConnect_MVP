import { useNavigate } from "react-router-dom";
import type { Appointment } from "../../services/types";

interface Props {
  appointment: Appointment;
}

export default function AppointmentRow({ appointment }: Props) {
  const navigate = useNavigate();

  const formattedDateTime = new Date(appointment.dateTime).toLocaleString("nb-NO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <tr className="animate__animated animate__fadeInUp">
      <td>{formattedDateTime}</td>
      <td>{appointment.task ?? "No task specified"}</td>
      <td>{appointment.clientName ?? "Unknown client"}</td>
      <td>
        {appointment.resolvedLocation ? (
          <span
            className="d-inline-flex align-items-center text-muted-custom"
            title={appointment.resolvedLocation}
          >
            <i className="bi bi-geo-alt-fill icon-primary me-1"></i>
            <span className="location-text">{appointment.resolvedLocation}</span>
          </span>
        ) : (
          <span className="badge badge-warning-caregiver">No location available</span>
        )}
      </td>
      <td>
        <button
          type="button"
          className="btn btn-accent-caregiver btn-sm"
          onClick={() =>
            navigate(`/caregiver/appointments/${appointment.appointmentId}`)
          }
        >
          View
        </button>
      </td>
    </tr>
  );
}

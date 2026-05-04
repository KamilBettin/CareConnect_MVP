import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { caregiverDashboardApi } from "../../services/api";
import type { Appointment } from "../../services/types";
import { toast } from "react-toastify";

export default function AppointmentDetailsPage() {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAppointment = async () => {
      try {
        const token = localStorage.getItem("token") || "";
        const data = await caregiverDashboardApi.getAppointmentDetails(Number(appointmentId));
        setAppointment(data);
      } catch (err: any) {
        const msg = err.response?.data?.message || "Failed to load appointment details.";
        toast.error(msg);
        if (err.response?.status === 401) navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    if (appointmentId) fetchAppointment();
  }, [appointmentId, navigate]);

  if (loading) return <p className="text-muted-custom">Loading appointment...</p>;
  if (!appointment) return <p className="text-muted-custom">Appointment not found.</p>;

  return (
    <div className="container mt-4 animate__animated animate__fadeIn">
      <div className="card-caregiver mb-4">
        <div className="card-body">
          <h4 className="caregiver-heading mb-3">Appointment Details</h4>

          <table className="table table-caregiver">
            <tbody>
              <tr>
                <th scope="row">ID</th>
                <td>{appointment.appointmentId}</td>
              </tr>
              <tr>
                <th scope="row">Date & Time</th>
                <td>
  {new Date(appointment.dateTime).toLocaleDateString("nb-NO")}{" "}
  {new Date(appointment.dateTime).toLocaleTimeString("nb-NO", {
    hour: "2-digit",
    minute: "2-digit",
  })}
</td>

              </tr>
              <tr>
                <th scope="row">Task</th>
                <td>{appointment.task ?? "None"}</td>
              </tr>
              <tr>
                <th scope="row">Client</th>
                <td>{appointment.clientName ?? "Unknown"}</td>
              </tr>
              <tr>
                <th scope="row">Caregiver</th>
                <td>{appointment.caregiverName ?? "Unknown"}</td>
              </tr>
              <tr>
                <th scope="row">Location</th>
                <td>
                  {appointment.resolvedLocation ? (
                    <span
                      className="d-inline-flex align-items-center text-muted-custom"
                      title={appointment.resolvedLocation}
                    >
                      <i className="bi bi-geo-alt-fill icon-primary me-1"></i>
                      <span className="location-text">
                        {appointment.resolvedLocation}
                      </span>
                    </span>
                  ) : (
                    <span className="badge badge-warning-caregiver">No location available</span>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Comment</th>
                <td>{appointment.comment?.trim() || "None"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4">
        <Link to="/caregiver/dashboard" className="btn btn-secondary-caregiver">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

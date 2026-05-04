import AppointmentRow from "./AppointmentRow";
import type { Appointment } from "../../services/types";

interface Props {
  appointments: Appointment[];
}

export default function AppointmentTable({ appointments }: Props) {
  if (!appointments.length) {
    return (
      <tbody>
        <tr>
          <td colSpan={5} className="text-muted-custom text-center">
            No appointments found.
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <div className="animate__animated animate__fadeIn">
      <table className="table table-caregiver table-hover">
        <thead>
          <tr>
            <th scope="col">Date & Time</th>
            <th scope="col">Task</th>
            <th scope="col">Client</th>
            <th scope="col">Location</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <AppointmentRow
              key={appointment.appointmentId}
              appointment={appointment}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

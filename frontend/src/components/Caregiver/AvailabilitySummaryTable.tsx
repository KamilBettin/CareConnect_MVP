import type { AvailabilitySlot } from "@/services/types";

interface Props {
  slots: AvailabilitySlot[];
}

export default function AvailabilitySummaryTable({ slots }: Props) {
  if (!slots?.length) {
    return <p className="text-muted-custom">No availability slots found.</p>;
  }

  return (
    <div className="animate__animated animate__fadeIn">
      <table className="table table-caregiver table-hover">
        <thead>
          <tr>
            <th scope="col">Start</th>
            <th scope="col">End</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => (
            <tr key={slot.id}>
              <td>{new Date(slot.startTime).toLocaleString("nb-NO")}</td>
              <td>{new Date(slot.endTime).toLocaleString("nb-NO")}</td>
              <td>
                {slot.notes?.trim() ? (
                  slot.notes
                ) : (
                  <i className="text-muted-custom">None</i>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

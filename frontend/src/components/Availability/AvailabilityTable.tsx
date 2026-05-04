import AvailabilityRow from "./AvailabilityRow";
import type { AvailabilitySlot } from "../../services/types";

interface Props {
  slots: AvailabilitySlot[];
  onDelete: (id: number) => void;
}

export default function AvailabilityTable({ slots, onDelete }: Props) {
  return (
    <table className="table table-caregiver table-hover">
      <thead>
        <tr>
          <th scope="col">Start</th>
          <th scope="col">End</th>
          <th scope="col">Notes</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {slots.length === 0 ? (
          <tr>
            <td colSpan={4} className="text-muted-custom text-center">
              No availability slots found.
            </td>
          </tr>
        ) : (
          slots.map((slot) => (
            <AvailabilityRow
              key={slot.id}
              slot={slot}
              onDelete={() => onDelete(slot.id)} // bind id here
            />
          ))
        )}
      </tbody>
    </table>
  );
}

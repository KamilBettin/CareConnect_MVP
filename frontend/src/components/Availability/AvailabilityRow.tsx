import { useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDeleteModal from "../Common/ConfirmDeleteModal";
import type { AvailabilitySlot } from "../../services/types";

interface Props {
  slot: AvailabilitySlot;
  onDelete: (id: number) => void;
}

export default function AvailabilityRow({ slot, onDelete }: Props) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <tr>
        <td>{new Date(slot.startTime).toLocaleString("nb-NO")}</td>
        <td>{new Date(slot.endTime).toLocaleString("nb-NO")}</td>
        <td>
          {slot.notes?.trim() ? (
            slot.notes
          ) : (
            <i className="text-muted-custom">None</i>
          )}
        </td>
        <td>
          {/* Bigger Edit button */}
          <Link
            to={`/caregiver/availability/edit/${slot.id}`}
            className="btn btn-edit-caregiver btn-primary-caregiver me-2"
          >
            Edit
          </Link>

          {/* Smaller Delete button */}
          <button
            className="btn btn-delete-caregiver btn-danger-caregiver"
            onClick={() => setShowModal(true)}
          >
            Delete
          </button>
        </td>
      </tr>

      {/* Render modal outside of table row */}
      {showModal && (
        <ConfirmDeleteModal
          startTime={slot.startTime}
          endTime={slot.endTime}
          onClose={() => setShowModal(false)}
          onConfirm={() => {
            onDelete(slot.id);
            setShowModal(false);
          }}
        />
      )}
    </>
  );
}

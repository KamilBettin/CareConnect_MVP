import type { FC } from "react";

interface Props {
  startTime: string;
  endTime: string;
  onClose: () => void;   // closes the modal
  onConfirm: () => void; // parent callback to perform deletion
}

const ConfirmDeleteModal: FC<Props> = ({ startTime, endTime, onClose, onConfirm }) => {
  return (
    <div className="modal show d-block modal-backdrop-caregiver" tabIndex={-1}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content card-caregiver">
          <div className="modal-header">
            <h5 className="modal-title caregiver-heading">Confirm Availability Deletion</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onClose}
            ></button>
          </div>

          <div className="modal-body text-main">
            <p>
              You are about to <strong>permanently remove</strong> this availability slot:
            </p>
            <p>
              <strong>{new Date(startTime).toLocaleString("nb-NO")}</strong> →{" "}
              <strong>{new Date(endTime).toLocaleString("nb-NO")}</strong>
            </p>
            <p className="text-muted-custom">
              Once deleted, this slot will no longer be available for appointments.
              If you only want to adjust the time or notes, please use the <strong>Edit</strong> option instead.
            </p>
          </div>

          <div className="modal-footer">
            <button
              className="btn btn-danger-caregiver btn-delete-caregiver"
              onClick={onConfirm} // delegate deletion to parent
            >
              Yes, delete this slot
            </button>
            <button
              className="btn btn-secondary-caregiver btn-edit-caregiver"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDeleteModal;

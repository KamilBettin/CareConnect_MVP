import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { caregiverDashboardApi } from "../../services/api";
import type { AvailabilitySlot, ApiErrorShape } from "../../services/types";
import { toast } from "react-toastify";

export default function EditAvailabilityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [slot, setSlot] = useState<AvailabilitySlot | null>(null);
  const [form, setForm] = useState({
    startTime: "",
    endTime: "",
    notes: "",
  });

  useEffect(() => {
    const fetchSlot = async () => {
      try {
        const token = localStorage.getItem("token") || "";
        const found = await caregiverDashboardApi.getAvailabilityById(
          token,
          Number(id)
        );

        if (!found) {
          toast.error("Slot not found.", { className: "toast-caregiver-error" });
          navigate("/caregiver/availability");
          return;
        }

        setSlot(found);
        setForm({
          startTime: found.startTime.slice(0, 16),
          endTime: found.endTime.slice(0, 16),
          notes: found.notes ?? "",
        });
      } catch (err: any) {
        console.error("Error fetching availability:", err);
        toast.error(err.response?.data?.message || "Failed to load slot.", {
          className: "toast-caregiver-error",
        });
        navigate("/caregiver/availability");
      }
    };

    fetchSlot();
  }, [id, navigate]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem("token") || "";
      const response: ApiErrorShape = await caregiverDashboardApi.updateAvailability(
        token,
        Number(id),
        {
          id: Number(id),
          startTime:
            form.startTime.length === 16 ? form.startTime + ":00" : form.startTime,
          endTime:
            form.endTime.length === 16 ? form.endTime + ":00" : form.endTime,
          notes: form.notes.trim() === "" ? null : form.notes,
        }
      );

      if (response?.message) {
        switch (response.title) {
          case "Success":
            toast.success(response.message, { className: "toast-caregiver-success" });
            navigate("/caregiver/availability");
            break;
          case "Validation Error":
            if (response.message.toLowerCase().includes("overlapping")) {
              toast.warning(response.message, { className: "toast-caregiver-warning" });
            } else {
              toast.error(response.message, { className: "toast-caregiver-error" });
            }
            break;
          case "Not Found":
            toast.error(response.message, { className: "toast-caregiver-error" });
            break;
          default:
            toast.info(response.message, { className: "toast-caregiver-warning" });
            break;
        }
      } else {
        toast.success("The slot was successfully edited/changed.", {
          className: "toast-caregiver-success",
        });
        navigate("/caregiver/availability");
      }
    } catch (err: any) {
      console.error("Error updating slot:", err);
      toast.error(
        err.response?.data?.message ||
          "Failed to update slot. Please try again with a valid time range.",
        { className: "toast-caregiver-error" }
      );
    }
  };

  if (!slot) return <p className="text-muted-custom">Loading slot...</p>;

  return (
    <div className="container mt-4 animate__animated animate__fadeIn">
      <div className="card card-caregiver">
        <div className="card-body">
          <h2 className="caregiver-heading mb-4">Edit Availability Slot</h2>

          <div className="mb-3">
            <label htmlFor="startTime" className="form-label fw-bold">
              Start Time
            </label>
            <input
              id="startTime"
              type="datetime-local"
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
              className="form-control input-caregiver"
              aria-label="Start time"
            />
          </div>

          <div className="mb-3">
            <label htmlFor="endTime" className="form-label fw-bold">
              End Time
            </label>
            <input
              id="endTime"
              type="datetime-local"
              name="endTime"
              value={form.endTime}
              onChange={handleChange}
              className="form-control input-caregiver"
              aria-label="End time"
            />
          </div>

          <div className="mb-3">
            <label htmlFor="notes" className="form-label fw-bold">
              Notes
            </label>
            <textarea
              id="notes"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              className="form-control input-caregiver"
              aria-label="Notes"
            />
          </div>

          <div className="d-flex gap-2">
            <button className="btn btn-primary-caregiver" onClick={handleSave}>
              Save
            </button>
            <button
              className="btn btn-secondary-caregiver"
              onClick={() => navigate("/caregiver/availability")}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

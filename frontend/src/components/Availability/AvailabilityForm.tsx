import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Resolver, SubmitHandler } from "react-hook-form";
import * as yup from "yup";
import type { AvailabilitySlotCreate } from "../../services/types";
import { caregiverDashboardApi } from "../../services/api";

interface Props {
  // Parent handles both success and error notifications
  onSuccess: () => void;
  onError?: (message: string) => void; // optional error callback
}

// Validation schema with custom rules
const schema = yup.object().shape({
  startTime: yup
    .string()
    .required("Start time is required")
    .test("not-in-past", "Start time cannot be in the past", (value) => {
      if (!value) return false;
      const selected = new Date(value);
      const today = new Date();
      today.setSeconds(0, 0);
      return selected >= today;
    }),
  endTime: yup
    .string()
    .required("End time is required")
    .test("after-start", "End time must be after start time", function (value) {
      const { startTime } = this.parent;
      if (!value || !startTime) return false;
      return new Date(value) > new Date(startTime);
    }),
  notes: yup
    .string()
    .notRequired()
    .max(250, "Notes must be under 250 characters"),
});

// Helper: ensure seconds are included
const formatToIsoMinutes = (value: string) =>
  value.length === 16 ? value + ":00" : value;

export default function AvailabilityForm({ onSuccess, onError }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AvailabilitySlotCreate>({
    resolver: yupResolver(schema) as Resolver<AvailabilitySlotCreate>,
    defaultValues: {
      startTime: new Date().toISOString().slice(0, 16),
      endTime: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
      notes: "",
    },
  });

  const onSubmit: SubmitHandler<AvailabilitySlotCreate> = async (data) => {
    try {
      const token = localStorage.getItem("token") || "";

      const payload: AvailabilitySlotCreate = {
        startTime: formatToIsoMinutes(data.startTime),
        endTime: formatToIsoMinutes(data.endTime),
        notes: data.notes?.trim() ? data.notes.trim() : null,
      };

      await caregiverDashboardApi.addAvailability(token, payload);

      reset();
      onSuccess(); // parent decides how to notify
    } catch (err: any) {
      const backendMessage =
        typeof err?.response?.data === "string"
          ? err.response.data
          : err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err?.response?.data?.title;

      const message =
        backendMessage ||
        "Failed to add availability. Please check your input and try again.";

      if (onError) {
        onError(message); // bubble error to parent
      } else {
        throw new Error(message); // fallback if parent doesn’t provide onError
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mb-4">
      <div className="mb-3">
        <label htmlFor="startTime" className="form-label fw-bold">
          Start Time
        </label>
        <input
          id="startTime"
          type="datetime-local"
          className="form-control input-caregiver"
          {...register("startTime")}
          aria-label="Start time"
        />
        {errors.startTime && (
          <span className="text-danger">{errors.startTime.message}</span>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="endTime" className="form-label fw-bold">
          End Time
        </label>
        <input
          id="endTime"
          type="datetime-local"
          className="form-control input-caregiver"
          {...register("endTime")}
          aria-label="End time"
        />
        {errors.endTime && (
          <span className="text-danger">{errors.endTime.message}</span>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="notes" className="form-label fw-bold">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          className="form-control input-caregiver"
          rows={2}
          maxLength={250}
          {...register("notes")}
          aria-label="Notes"
        />
        {errors.notes && (
          <span className="text-danger">{errors.notes.message}</span>
        )}
      </div>

      <button type="submit" className="btn btn-primary-caregiver">
        Add Slot
      </button>
    </form>
  );
}

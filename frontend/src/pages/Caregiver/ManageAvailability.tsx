import { useEffect, useState } from "react";
import AvailabilityForm from "../../components/Availability/AvailabilityForm";
import AvailabilityTable from "../../components/Availability/AvailabilityTable";
import StatusAlert from "../../components/Common/StatusAlert";
import NavigationButtons from "../../components/Common/NavigationButtons";
import type { AvailabilitySlot } from "../../services/types";
import { caregiverDashboardApi } from "../../services/api";
import { toast } from "react-toastify";

export default function ManageAvailability() {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [statusMessage, setStatusMessage] = useState("");

  // Fetch all slots from backend
  const fetchSlots = async () => {
    try {
      const token = localStorage.getItem("token") || "";
      const data = await caregiverDashboardApi.getAvailability(token);

      // Filter: only today and future slots
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const upcomingSlots = data.filter((slot: AvailabilitySlot) => {
        const slotDate = new Date(slot.startTime);
        slotDate.setHours(0, 0, 0, 0);
        return slotDate >= today;
      });

      setSlots(upcomingSlots);
    } catch (err: any) {
      const msg =
        err.response?.data?.message || "Failed to load availability slots.";
      setStatusMessage(msg);
    }
  };

  // Delete handler
  const handleDelete = async (id: number) => {
    try {
      const token = localStorage.getItem("token") || "";
      const deletedSlot = await caregiverDashboardApi.deleteAvailability(token, id);

      toast.success(
        `Slot from ${new Date(deletedSlot.startTime).toLocaleString("nb-NO", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })} 
         to ${new Date(deletedSlot.endTime).toLocaleString("nb-NO", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })} deleted successfully`
      );

      setSlots((prevSlots) => prevSlots.filter((slot) => slot.id !== id));
    } catch (err: any) {
      const msg =
        err.response?.data?.message || "Failed to delete availability slot.";
      toast.error(msg);
    }
  };

  // Refresh slots after creating a new one
  const handleCreateSuccess = async () => {
    try {
      await fetchSlots();
      toast.success("Slot added successfully.");
    } catch (err: any) {
      const msg =
        err.response?.data?.message || "Failed to add availability slot.";
      toast.error(msg);
    }
  };

  // Handle errors bubbled up from AvailabilityForm
  const handleCreateError = (message: string) => {
    // ✅ Distinguish overlapping slot errors as warnings
    if (message.toLowerCase().includes("overlapping")) {
      toast.warning(message);
    } else {
      toast.error(message);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  return (
    <div className="container mt-4 animate__animated animate__fadeIn">
      <div className="card card-caregiver">
        <div className="card-body">
          <h2 className="caregiver-heading mb-4">Manage Availability</h2>

          {statusMessage && <StatusAlert message={statusMessage} />}

          {/* Form for creating new slots */}
          <AvailabilityForm
            onSuccess={handleCreateSuccess}
            onError={handleCreateError}
          />

          <h4 className="caregiver-heading mt-5">Existing Availability</h4>
          <AvailabilityTable slots={slots} onDelete={handleDelete} />

          <div className="mt-4">
            <NavigationButtons
              links={[
                {
                  label: "Go to Dashboard",
                  to: "/caregiver/dashboard",
                  variant: "secondary-caregiver",
                },
                {
                  label: "Go to Calendar",
                  to: "/caregiver/calendar",
                  variant: "primary-caregiver",
                },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

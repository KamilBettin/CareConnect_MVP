interface Props {
  showPast: boolean;
  setShowPast: (value: boolean) => void;
}

export default function CalendarToggle({ showPast, setShowPast }: Props) {
  return (
    <div className="mb-3 d-flex align-items-center">
      <input
        type="checkbox"
        id="togglePast"
        className="form-check-input input-caregiver me-2"
        checked={showPast}
        onChange={() => setShowPast(!showPast)}
        aria-label="Toggle past appointments"
      />
      <label htmlFor="togglePast" className="fw-bold text-main">
        Show past appointments/availabilities
      </label>
    </div>
  );
}

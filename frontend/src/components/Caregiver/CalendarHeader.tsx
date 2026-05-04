interface Props {
  caregiverName: string;
}

export default function CalendarHeader({ caregiverName }: Props) {
  return (
    <div className="card card-caregiver mb-4">
      <div className="card-body">
        <h2 className="caregiver-heading">
          Caregiver Calendar for <span className="text-main">{caregiverName}</span>
        </h2>
      </div>
    </div>
  );
}

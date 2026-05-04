interface Props {
  message: string;
}

export default function StatusAlert({ message }: Props) {
  return (
    <div className="alert alert-caregiver alert-dismissible fade show" role="alert">
      <span className="text-main">{message}</span>
      <button
        type="button"
        className="btn-close"
        aria-label="Close"
        onClick={(e) => {
          // hide alert manually
          const parent = (e.target as HTMLElement).closest(".alert");
          if (parent) parent.remove();
        }}
      ></button>
    </div>
  );
}

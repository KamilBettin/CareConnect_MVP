import { Link } from "react-router-dom";

type Variant =
  | "primary"
  | "secondary"
  | "accent"
  | "danger"
  | "primary-caregiver"
  | "secondary-caregiver"
  | "accent-caregiver"
  | "danger-caregiver";

interface NavLink {
  label: string;
  to: string;
  variant?: Variant;
}

interface Props {
  links: NavLink[];
}

export default function NavigationButtons({ links }: Props) {
  // Map variant to caregiver-theme class
  const getButtonClass = (variant?: Variant) => {
    switch (variant) {
      case "secondary":
      case "secondary-caregiver":
        return "btn btn-secondary-caregiver";
      case "accent":
      case "accent-caregiver":
        return "btn btn-accent-caregiver";
      case "danger":
      case "danger-caregiver":
        return "btn btn-danger-caregiver";
      case "primary":
      case "primary-caregiver":
      default:
        return "btn btn-primary-caregiver";
    }
  };

  return (
    <div className="mt-4 d-flex gap-3">
      {links.map((link, index) => (
        <Link key={index} to={link.to} className={getButtonClass(link.variant)}>
          {link.label}
        </Link>
      ))}
    </div>
  );
}

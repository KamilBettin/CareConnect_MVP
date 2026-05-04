import { FieldError } from "react-hook-form";

interface Props {
  label: string;
  placeholder?: string;
  error?: FieldError;
  register: any;
  name: string;
  type?: string;
}

export default function TextInput({ label, placeholder, error, register, name, type = "text" }: Props) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <input
        type={type}
        className="form-control"
        placeholder={placeholder}
        {...register(name)}
      />
      {error && <span className="text-danger">{error.message}</span>}
    </div>
  );
}

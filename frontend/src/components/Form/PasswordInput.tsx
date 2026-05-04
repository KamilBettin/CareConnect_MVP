import { FieldError } from "react-hook-form";

interface Props {
  label: string;
  error?: FieldError;
  register: any;
  name: string;
}

export default function PasswordInput({ label, error, register, name }: Props) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <input
        type="password"
        className="form-control"
        {...register(name)}
      />
      {error && <span className="text-danger">{error.message}</span>}
    </div>
  );
}

import { ReactNode } from "react";

export default function FormSection({ children }: { children: ReactNode }) {
  return <div className="mb-4">{children}</div>;
}

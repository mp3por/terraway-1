import { FSpinner } from "@client/components/f_spinner/f_spinner";

export default function Loading() {
  return (
    <div className="flex h-screen items-center justify-center">
      <FSpinner testid="page-loading-spinner" className="h-10 w-10 animate-spin" />
    </div>
  );
}

import { ErrorState } from "@/components/ui/ErrorState";

// An unknown claim id or route (the static host serves this as 404.html).
export default function NotFound() {
  return (
    <div className="page">
      <ErrorState variant="notfound" />
    </div>
  );
}

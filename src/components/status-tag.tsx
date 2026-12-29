import { STATUS_LABELS, type RequestStatus } from "@/lib/requests";

const styles: Record<RequestStatus, string> = {
  open: "bg-safety text-ink",
  in_progress: "bg-[#1257c4] text-white",
  fixed: "bg-[#1b6b3a] text-white",
  cancelled: "border border-muted text-muted",
};

export function StatusTag({ status }: { status: RequestStatus }) {
  return (
    <span
      className={`inline-block rounded-sm px-2 py-0.5 font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

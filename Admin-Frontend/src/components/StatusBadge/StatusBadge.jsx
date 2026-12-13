import "./StatusBadge.css";

const STATUS_CLASS_MAP = {
  Pending: "pending",
  Preparing: "preparing",
  Ready: "ready",
  Delivered: "delivered",
  Cancelled: "cancelled",
};

export default function StatusBadge({ status }) {
  const modifier = STATUS_CLASS_MAP[status] || "delivered";
  return (
    <span className={`status-badge status-badge--${modifier}`}>
      {status}
    </span>
  );
}

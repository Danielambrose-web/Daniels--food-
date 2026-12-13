import { useEffect } from "react";
import { CloseIcon } from "../Icons";
import StatusBadge from "../StatusBadge/StatusBadge";
import { formatMinutesAgo, formatNaira } from "../../utils/formatters";
import { ORDER_STATUS_FLOW } from "../../data/initialData";
import "./OrderModal.css";

export default function OrderModal({ order, onClose, onUpdateStatus }) {
  useEffect(() => {
    if (!order) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [order, onClose]);

  if (!order) return null;

  const nextStatuses = ORDER_STATUS_FLOW[order.status] || [];

  const getActionLabel = (nextStatus) => {
    if (nextStatus === "Preparing") return "Accept Order";
    if (nextStatus === "Ready") return "Mark Ready";
    if (nextStatus === "Delivered") return "Mark Delivered";
    if (nextStatus === "Cancelled") return "Cancel Order";
    return nextStatus;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="order-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="order-modal__header">
          <div>
            <div className="order-modal__title-row">
              <h2 id="order-modal-title">Order {order.id}</h2>
              <StatusBadge status={order.status} />
            </div>
            <p className="order-modal__meta">
              Placed {formatMinutesAgo(order.minutesAgo)} · {order.orderType}
            </p>
          </div>
          <button
            type="button"
            className="order-modal__close"
            onClick={onClose}
            aria-label="Close order details"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="order-modal__body">
          <div className="order-modal__section">
            <h3>Customer Details</h3>
            <div className="order-modal__details-grid">
              <div>
                <span className="order-modal__label">Customer</span>
                <strong>{order.customer}</strong>
              </div>
              <div>
                <span className="order-modal__label">Phone</span>
                <span>{order.phone || "—"}</span>
              </div>
              <div>
                <span className="order-modal__label">Email</span>
                <span>{order.email || "—"}</span>
              </div>
              <div>
                <span className="order-modal__label">Address</span>
                <span>{order.address || "Pickup"}</span>
              </div>
            </div>
            {order.notes && (
              <div className="order-modal__note">
                <span className="order-modal__label">Kitchen note</span>
                <p>{order.notes}</p>
              </div>
            )}
          </div>

          <div className="order-modal__section">
            <h3>Order Items</h3>
            <div className="order-modal__items">
              {(order.items || []).map((line, index) => (
                <div key={`${line.name}-${index}`} className="order-modal__item">
                  <span>
                    {line.quantity} × {line.name}
                  </span>
                  <strong>{formatNaira(line.price * line.quantity)}</strong>
                </div>
              ))}
            </div>
            <div className="order-modal__total">
              <span>Total</span>
              <strong>{formatNaira(order.total)}</strong>
            </div>
          </div>
        </div>

        <div className="order-modal__footer">
          <button type="button" className="order-modal__btn-ghost" onClick={onClose}>
            Close
          </button>

          <div className="order-modal__actions">
            {nextStatuses.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                className={
                  nextStatus === "Cancelled"
                    ? "order-modal__btn-danger"
                    : "order-modal__btn-primary"
                }
                onClick={() => {
                  onUpdateStatus(order.id, nextStatus);
                  onClose();
                }}
              >
                {getActionLabel(nextStatus)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { Link, useLocation } from "react-router-dom";
import Button from "../../components/Button/Button";
import "./OrderConfirmation.css";

function OrderConfirmation() {
  const location = useLocation();
  const order = location.state || {};

  const customer = order.customer || {};
  const items = order.items || [];
  const total = order.total || 0;
  const orderNumber = order.orderNumber || "FD-000000";
  const whatsappUrl = order.whatsappUrl;

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="order-confirmation-page">
      <section className="confirmation-card">
        <div className="confirmation-badge" aria-hidden="true">
          ✓
        </div>

        <p className="confirmation-eyebrow">Almost there</p>
        <h1>Thanks, {customer.fullName || "friend"}!</h1>
        <p className="confirmation-copy">
          Your order details are ready. Send them to our team on WhatsApp to
          confirm your order.
        </p>

        <div className="confirmation-meta">
          <div>
            <span>Order reference</span>
            <strong>{orderNumber}</strong>
          </div>
          <div>
            <span>Order type</span>
            <strong>{customer.orderType || "Delivery"}</strong>
          </div>
          <div>
            <span>Estimated time</span>
            <strong>{customer.preferredTime || "As soon as possible"}</strong>
          </div>
        </div>

        <div className="confirmation-layout">
          <div className="confirmation-panel">
            <h2>Order details</h2>

            {items.length === 0 ? (
              <p className="empty-state">No items in this order.</p>
            ) : (
              <div className="confirmation-items">
                {items.map((item) => (
                  <div className="confirmation-item" key={item.id}>
                    <div>
                      <h3>{item.name}</h3>
                      <p>
                        {item.quantity} × ₦{item.price.toLocaleString()}
                      </p>
                    </div>
                    <strong>₦{(item.price * item.quantity).toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="confirmation-total">
              <span>{itemCount} item{itemCount === 1 ? "" : "s"}</span>
              <strong>₦{total.toLocaleString()}</strong>
            </div>
          </div>

          <div className="confirmation-panel confirmation-panel--customer">
            <h2>Customer info</h2>

            <ul className="customer-list">
              <li>
                <span>Name</span>
                <strong>{customer.fullName || "Not provided"}</strong>
              </li>
              <li>
                <span>Email</span>
                <strong>{customer.email || "Not provided"}</strong>
              </li>
              <li>
                <span>Phone</span>
                <strong>{customer.phone || "Not provided"}</strong>
              </li>
              <li>
                <span>Preferred time</span>
                <strong>{customer.preferredTime || "Not provided"}</strong>
              </li>
              <li>
                <span>{customer.orderType === "Pickup" ? "Order type" : "Address"}</span>
                <strong>
                  {customer.orderType === "Pickup"
                    ? "Pickup"
                    : customer.address || "Not provided"}
                </strong>
              </li>
            </ul>
          </div>
        </div>

        <div className="confirmation-actions">
          {whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noreferrer">
              <Button label="Send order on WhatsApp" variant="secondary" />
            </a>
          )}
          <Link to="/menu">
            <Button label="Order more food" variant="secondary" />
          </Link>
          <Link to="/">
            <Button label="Back to home" variant="primary" />
          </Link>
        </div>
      </section>
    </main>
  );
}

export default OrderConfirmation;

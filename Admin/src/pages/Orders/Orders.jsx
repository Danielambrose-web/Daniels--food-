import { useMemo, useState } from "react";
import { SearchIcon } from "../../components/Icons";
import StatusBadge from "../../components/StatusBadge/StatusBadge";
import OrderModal from "../../components/OrderModal/OrderModal";
import { useAdmin } from "../../context/useAdmin";
import { formatMinutesAgo, formatNaira } from "../../utils/formatters";
import "./Orders.css";

const STATUS_TABS = ["All", "Pending", "Preparing", "Ready", "Delivered"];

export default function Orders() {
  const { orders, orderCounts, acceptOrder, updateOrderStatus } = useAdmin();
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesTab = activeTab === "All" || order.status === activeTab;
      if (!matchesTab) return false;
      if (!query) return true;
      return (
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.itemsSummary.toLowerCase().includes(query)
      );
    });
  }, [orders, activeTab, searchQuery]);

  const selectedOrder = selectedOrderId
    ? orders.find((order) => order.id === selectedOrderId) || null
    : null;

  return (
    <div className="orders-page">
      <div className="orders-toolbar">
        <div className="orders-tabs" role="tablist" aria-label="Filter orders by status">
          {STATUS_TABS.map((status) => {
            const count = orderCounts[status] ?? 0;
            const isActive = activeTab === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`orders-tab${isActive ? " is-active" : ""}`}
                onClick={() => setActiveTab(status)}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>

        <div className="orders-search">
          <SearchIcon size={15} />
          <input
            type="search"
            placeholder="Search order..."
            aria-label="Search orders"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
      </div>

      <div className="panel-card">
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Time</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="orders-empty">
                    No matching orders found.{" "}
                    <button
                      type="button"
                      className="orders-empty__reset"
                      onClick={() => {
                        setActiveTab("All");
                        setSearchQuery("");
                      }}
                    >
                      Reset filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="admin-table__row-clickable"
                    onClick={() => setSelectedOrderId(order.id)}
                  >
                    <td className="cell-strong">{order.id}</td>
                    <td>{order.customer}</td>
                    <td className="cell-muted">{order.itemsSummary}</td>
                    <td className="cell-strong">{formatNaira(order.total)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="cell-muted">{formatMinutesAgo(order.minutesAgo)}</td>
                    <td>
                      {order.status === "Pending" ? (
                        <button
                          type="button"
                          className="orders-action-btn orders-action-btn--accept"
                          onClick={(event) => {
                            event.stopPropagation();
                            acceptOrder(order.id);
                          }}
                        >
                          Accept
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="orders-action-btn orders-action-btn--view"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedOrderId(order.id);
                          }}
                        >
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <OrderModal
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onUpdateStatus={updateOrderStatus}
      />
    </div>
  );
}

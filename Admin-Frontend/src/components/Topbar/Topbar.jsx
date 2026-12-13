import { useEffect, useRef, useState } from "react";
import { BellIcon, HamburgerIcon } from "../Icons";
import { useAdmin } from "../../context/useAdmin";
import { formatDashboardDate, formatNaira } from "../../utils/formatters";
import "./Topbar.css";

const PAGE_TITLES = {
  overview: "Overview",
  orders: "Orders",
  menu: "Menu Items",
  analytics: "Analytics",
};

export default function Topbar({ activePage, onOpenSidebar, onNavigate }) {
  const { pendingOrders, unreadAlertsCount, markAllAlertsRead } = useAdmin();
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!bellOpen) return undefined;
    const handleOutside = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [bellOpen]);

  const showDatePill = activePage === "overview" || activePage === "orders";
  const showBell = activePage === "overview";
  const todayLabel = formatDashboardDate();

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <HamburgerIcon size={18} />
        </button>
        <h1 className="topbar__title">{PAGE_TITLES[activePage] || "Overview"}</h1>
      </div>

      <div className="topbar__right">
        {showDatePill && <span className="topbar__date-pill">{todayLabel}</span>}

        {showBell && (
          <div className="topbar__bell-wrap" ref={bellRef}>
            <button
              type="button"
              className="topbar__bell-btn"
              aria-label="Order notifications"
              aria-expanded={bellOpen}
              onClick={() => setBellOpen((prev) => !prev)}
            >
              <BellIcon size={16} />
              {unreadAlertsCount > 0 && <span className="topbar__bell-dot" />}
            </button>

            {bellOpen && (
              <div className="topbar__popover" role="dialog" aria-label="Pending order notifications">
                <div className="topbar__popover-head">
                  <span>Pending Orders ({pendingOrders.length})</span>
                  {unreadAlertsCount > 0 && (
                    <button
                      type="button"
                      className="topbar__mark-read"
                      onClick={markAllAlertsRead}
                    >
                      Mark read
                    </button>
                  )}
                </div>

                {pendingOrders.length === 0 ? (
                  <div className="topbar__popover-empty">
                    All incoming orders have been accepted.
                  </div>
                ) : (
                  <ul className="topbar__popover-list">
                    {pendingOrders.slice(0, 4).map((order) => (
                      <li key={order.id} className="topbar__popover-item">
                        <div>
                          <strong>{order.id}</strong> · {order.customer}
                          <div className="topbar__popover-sub">{order.itemsSummary}</div>
                        </div>
                        <span className="topbar__popover-price">
                          {formatNaira(order.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  className="topbar__popover-footer"
                  onClick={() => {
                    setBellOpen(false);
                    onNavigate("orders");
                  }}
                >
                  Open Orders queue →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

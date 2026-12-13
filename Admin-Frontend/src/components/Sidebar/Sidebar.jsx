import {
  AnalyticsIcon,
  CloseIcon,
  MenuIcon,
  OrdersIcon,
  OverviewIcon,
} from "../Icons";
import { useAdmin } from "../../context/useAdmin";
import "./Sidebar.css";

const MAIN_ITEMS = [
  { id: "overview", label: "Overview", icon: OverviewIcon },
  { id: "orders", label: "Orders", icon: OrdersIcon, showBadge: true },
  { id: "menu", label: "Menu Items", icon: MenuIcon },
];

const INSIGHT_ITEMS = [
  { id: "analytics", label: "Analytics", icon: AnalyticsIcon },
];

export default function Sidebar({ activePage, onNavigate, isOpen, onClose }) {
  const { pendingCount } = useAdmin();

  const handleSelect = (pageId) => {
    onNavigate(pageId);
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar${isOpen ? " sidebar--open" : ""}`}>
        <div className="sidebar__brand">
          <div>
            <div className="sidebar__brand-name">Daniels food</div>
            <div className="sidebar__brand-sub">Admin Dashboard</div>
          </div>

          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Dashboard navigation">
          <div className="sidebar__group">
            <div className="sidebar__group-label">MAIN</div>
            <ul className="sidebar__list">
              {MAIN_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`sidebar__item${isActive ? " is-active" : ""}`}
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <span className="sidebar__item-left">
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </span>
                      {item.showBadge && pendingCount > 0 && (
                        <span className="sidebar__badge">{pendingCount}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="sidebar__group">
            <div className="sidebar__group-label">INSIGHTS</div>
            <ul className="sidebar__list">
              {INSIGHT_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`sidebar__item${isActive ? " is-active" : ""}`}
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <span className="sidebar__item-left">
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__profile">
            <div className="sidebar__avatar">DA</div>
            <div className="sidebar__profile-info">
              <div className="sidebar__profile-name">Daniel Admin</div>
              <div className="sidebar__profile-role">Restaurant Owner</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

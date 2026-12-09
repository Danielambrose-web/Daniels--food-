import { useState } from "react";
import { ClockIcon, DollarIcon, OrdersIcon, UsersIcon } from "../../components/Icons";
import StatCard from "../../components/StatCard/StatCard";
import StatusBadge from "../../components/StatusBadge/StatusBadge";
import BarChart from "../../components/BarChart/BarChart";
import OrderModal from "../../components/OrderModal/OrderModal";
import { useAdmin } from "../../context/useAdmin";
import { formatNaira } from "../../utils/formatters";
import "./Overview.css";

export default function Overview({ onNavigate }) {
  const {
    todayRevenue,
    totalOrdersToday,
    avgPrepMinutes,
    customersToday,
    recentOrders,
    topDishesToday,
    weeklyRevenue,
    updateOrderStatus,
  } = useAdmin();

  const [selectedOrder, setSelectedOrder] = useState(null);

  const liveSelectedOrder = selectedOrder
    ? recentOrders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <div className="overview">
      <section className="overview__stats" aria-label="Today's key metrics">
        <StatCard
          icon={<DollarIcon size={17} />}
          tone="green"
          badgeText="+12%"
          badgeTone="positive"
          value={formatNaira(todayRevenue)}
          label="Revenue today"
        />
        <StatCard
          icon={<OrdersIcon size={17} />}
          tone="peach"
          badgeText="+5"
          badgeTone="positive"
          value={totalOrdersToday}
          label="Total orders"
        />
        <StatCard
          icon={<ClockIcon size={17} />}
          tone="amber"
          badgeText="-2 min"
          badgeTone="positive"
          value={`${avgPrepMinutes}m`}
          label="Avg. prep time"
        />
        <StatCard
          icon={<UsersIcon size={17} />}
          tone="coral"
          badgeText="-3"
          badgeTone="negative"
          value={customersToday}
          label="Customers today"
        />
      </section>

      <section className="overview__middle">
        <div className="panel-card">
          <div className="panel-card__header">
            <h2 className="panel-card__title">Recent Orders</h2>
            <button
              type="button"
              className="overview__view-all"
              onClick={() => onNavigate("orders")}
            >
              View all
            </button>
          </div>

          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="admin-table__row-clickable"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <td className="cell-strong">{order.id}</td>
                    <td className="cell-muted">{order.itemsSummary}</td>
                    <td className="cell-strong">{formatNaira(order.total)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card__header">
            <h2 className="panel-card__title">Top Dishes Today</h2>
          </div>

          {topDishesToday.length === 0 ? (
            <div className="top-dishes__empty">
              No menu items added yet.
            </div>
          ) : (
            <ul className="top-dishes">
              {topDishesToday.map((dish) => (
                <li key={dish.id} className="top-dishes__item">
                  <div className="top-dishes__left">
                    <div className="top-dishes__thumb" aria-hidden={!dish.image}>
                      {dish.image ? (
                        <img
                          src={dish.image}
                          alt={dish.name}
                          className="top-dishes__img"
                        />
                      ) : (
                        dish.emoji
                      )}
                    </div>
                    <div>
                      <div className="top-dishes__name">{dish.name}</div>
                      <div className="top-dishes__count">{dish.ordersCount} orders</div>
                    </div>
                  </div>

                  <div className="top-dishes__bar-track" aria-hidden="true">
                    <div
                      className="top-dishes__bar-fill"
                      style={{ width: `${Math.round(dish.ratio * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel-card overview__chart-card">
        <div className="panel-card__header">
          <h2 className="panel-card__title">Revenue this week</h2>
          <span className="overview__chart-range">Mon – Sun</span>
        </div>

        <div className="overview__chart-body">
          <BarChart
            data={weeklyRevenue}
            mutedVariant="gray"
            height={118}
            formatTooltip={(item) => `${item.label}: ${formatNaira(item.value)}`}
          />
        </div>
      </section>

      <OrderModal
        order={liveSelectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={updateOrderStatus}
      />
    </div>
  );
}

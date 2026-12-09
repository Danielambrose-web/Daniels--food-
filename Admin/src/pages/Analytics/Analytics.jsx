import {
  CheckCircleIcon,
  DollarIcon,
  OrdersIcon,
  TrendUpIcon,
} from "../../components/Icons";
import StatCard from "../../components/StatCard/StatCard";
import BarChart from "../../components/BarChart/BarChart";
import { useAdmin } from "../../context/useAdmin";
import { formatCompactNaira, formatNaira } from "../../utils/formatters";
import "./Analytics.css";

export default function Analytics() {
  const { weeklyRevenue, monthlyAnalytics } = useAdmin();

  const dailyRevenueData = weeklyRevenue.map((day) => ({
    ...day,
    muted: day.label === "Sun",
  }));

  const hourlyData = monthlyAnalytics.hourlyOrders.map((slot) => ({
    ...slot,
    muted: !slot.peak,
  }));

  return (
    <div className="analytics-page">
      <section className="analytics__stats" aria-label="Monthly analytics">
        <StatCard
          icon={<TrendUpIcon size={17} />}
          tone="green"
          badgeText="+18%"
          badgeTone="positive"
          value={formatCompactNaira(monthlyAnalytics.revenueThisMonth)}
          label="Revenue this month"
        />
        <StatCard
          icon={<OrdersIcon size={17} />}
          tone="peach"
          badgeText="+9%"
          badgeTone="positive"
          value={monthlyAnalytics.ordersThisMonth.toLocaleString("en-NG")}
          label="Orders this month"
        />
        <StatCard
          icon={<DollarIcon size={17} />}
          tone="amber"
          badgeText="+5%"
          badgeTone="positive"
          value={formatNaira(monthlyAnalytics.avgOrderValue)}
          label="Avg. order value"
        />
        <StatCard
          icon={<CheckCircleIcon size={17} />}
          tone="coral"
          badgeText="+2%"
          badgeTone="positive"
          value={`${monthlyAnalytics.completionRate}%`}
          label="Order completion rate"
        />
      </section>

      <section className="analytics__charts">
        <div className="panel-card">
          <div className="panel-card__header">
            <h2 className="panel-card__title">Daily revenue — this week</h2>
          </div>
          <div className="analytics__chart-body">
            <BarChart
              data={dailyRevenueData}
              mutedVariant="mint"
              height={128}
              formatTooltip={(item) => `${item.label}: ${formatNaira(item.value)}`}
            />
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card__header">
            <h2 className="panel-card__title">Orders by time of day</h2>
          </div>
          <div className="analytics__chart-body">
            <BarChart
              data={hourlyData}
              mutedVariant="mint"
              height={128}
              formatTooltip={(item) => `${item.label}: ${item.value} orders`}
            />
          </div>
        </div>
      </section>

      <section className="panel-card">
        <div className="panel-card__header">
          <h2 className="panel-card__title">Best performing dishes this month</h2>
        </div>

        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Dish</th>
                <th>Category</th>
                <th>Units sold</th>
                <th>Revenue</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {monthlyAnalytics.bestPerformingDishes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="analytics-empty">
                    No menu items added yet.
                  </td>
                </tr>
              ) : (
                monthlyAnalytics.bestPerformingDishes.map((dish) => {
                  const isPositive = dish.trend >= 0;
                  const trendLabel = isPositive ? `+${dish.trend}%` : `${dish.trend}%`;
                  return (
                    <tr key={dish.id}>
                      <td className="cell-strong">{dish.name}</td>
                      <td className="cell-muted">{dish.category}</td>
                      <td className="cell-strong">
                        {dish.unitsSold.toLocaleString("en-NG")}
                      </td>
                      <td className="cell-strong">{formatNaira(dish.revenue)}</td>
                      <td>
                        <span
                          className={`analytics-trend ${
                            isPositive
                              ? "analytics-trend--up"
                              : "analytics-trend--down"
                          }`}
                        >
                          {trendLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

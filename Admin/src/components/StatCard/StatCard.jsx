import "./StatCard.css";

export default function StatCard({
  icon,
  tone = "green",
  badgeText,
  badgeTone = "positive",
  value,
  label,
}) {
  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <div className={`stat-card__icon stat-card__icon--${tone}`}>
          {icon}
        </div>
        {badgeText && (
          <span className={`stat-card__trend stat-card__trend--${badgeTone}`}>
            {badgeText}
          </span>
        )}
      </div>

      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </article>
  );
}

import { useState } from "react";
import "./BarChart.css";

export default function BarChart({
  data = [],
  mutedVariant = "gray",
  formatTooltip,
  height = 120,
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="bar-chart">
      <div className="bar-chart__bars" style={{ height: `${height}px` }}>
        {data.map((item, idx) => {
          const pct =
            item.value === 0
              ? 4
              : Math.max(8, Math.round((item.value / maxValue) * 100));
          const isMuted = Boolean(item.muted) || item.value === 0;
          const tooltipText = formatTooltip
            ? formatTooltip(item)
            : `${item.label}: ${item.value}`;

          return (
            <div
              key={item.label}
              className="bar-chart__col"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {hoveredIndex === idx && (
                <div className="bar-chart__tooltip">{tooltipText}</div>
              )}
              <div
                className={`bar-chart__bar${
                  isMuted ? ` bar-chart__bar--muted-${mutedVariant}` : ""
                }`}
                style={{ height: `${pct}%` }}
                aria-label={tooltipText}
              />
            </div>
          );
        })}
      </div>

      <div className="bar-chart__labels">
        {data.map((item) => (
          <span key={item.label} className="bar-chart__label">
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function formatNaira(amount) {
  const numeric = Number(amount) || 0;
  return `₦${numeric.toLocaleString("en-NG")}`;
}

export function formatCompactNaira(amount) {
  const numeric = Number(amount) || 0;
  if (numeric >= 1_000_000) {
    return `₦${(numeric / 1_000_000).toFixed(2)}M`;
  }
  return formatNaira(numeric);
}

export function formatDashboardDate(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatMinutesAgo(minutesAgo) {
  if (minutesAgo < 1) return "Just now";
  if (minutesAgo < 60) return `${minutesAgo}m ago`;
  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

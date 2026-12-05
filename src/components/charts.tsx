export function BarChart({
  title,
  description,
  points,
}: {
  title: string;
  description: string;
  points: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = Math.max(points.length * 72, 220);
  return (
    <figure className="card">
      <figcaption>
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </figcaption>
      <svg viewBox={`0 0 ${width} 200`} role="img" aria-label={title} className="mt-4 w-full text-teal">
        {points.map((point, index) => {
          const bar = Math.round((point.value / max) * 120);
          const x = index * 72 + 18;
          const height = point.value > 0 ? Math.max(bar, 4) : 0;
          return (
            <g key={`${point.label}-${index}`}>
              <rect x={x} y={140 - height} width={28} height={height} rx={4} fill="currentColor" />
              <text x={x + 14} y={132 - height} textAnchor="middle" fontSize="12" fill="currentColor">
                {point.value}
              </text>
              <text x={x + 14} y={168} textAnchor="middle" fontSize="11" fill="currentColor">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

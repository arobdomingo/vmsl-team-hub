import { useId, useState } from 'react';

type Values = { points: number | null; scored: number | null; conceded: number | null };
type Metric = keyof Values;
const metrics: { key: Metric; label: string }[] = [
    { key: 'points', label: 'Points' },
    { key: 'scored', label: 'Goals scored' },
    { key: 'conceded', label: 'Goals conceded' },
];

/** Both bars use the same scale; unavailable values are never shown as zero. */
export default function MetricComparison({ label, sides, perGame = true }: {
    label: string;
    sides: { name: string; values: Values }[];
    perGame?: boolean;
}) {
    const [metric, setMetric] = useState<Metric>('points');
    const id = useId();
    const values = sides.map(side => side.values[metric]);
    const max = Math.max(0, ...values.filter((value): value is number => value !== null));
    const selected = metrics.find(item => item.key === metric)!;
    return <div className="metric-comparison">
        <div role="group" aria-label={`${label} metric`} className="metric-controls">
            {metrics.map(item => <button key={item.key} type="button" aria-pressed={metric === item.key}
                aria-controls={id} onClick={() => setMetric(item.key)}>{item.label}</button>)}
        </div>
        <div id={id} aria-live="polite" aria-atomic="true">
            <p className="mt-3 mb-4 text-sm text-gray-600">{selected.label}{perGame ? ' per game' : ''} · {metric === 'conceded' ? 'Lower is better' : 'Higher is better'}</p>
            <dl className="space-y-4">
                {sides.map((side, index) => {
                    const value = values[index];
                    return <div key={side.name}>
                        <div className="flex justify-between items-start gap-4 mb-2">
                            <dt className="text-sm font-medium break-words min-w-0">{side.name}</dt>
                            <dd className="text-xl font-bold tabular-nums shrink-0">{value === null ? <span className="text-sm font-normal text-gray-500">No data</span> : perGame ? value.toFixed(2) : value}</dd>
                        </div>
                        <div aria-hidden="true" className="comparison-track"><div className={`comparison-bar comparison-bar-${index}`} style={{ width: `${value === null || max === 0 ? 0 : Math.max(0, value) / max * 100}%` }} /></div>
                    </div>;
                })}
            </dl>
        </div>
    </div>;
}

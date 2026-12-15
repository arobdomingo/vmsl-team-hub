import { useId, useState } from 'react';
import MetricComparison from './MetricComparison';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import type { TeamAnalysis as Analysis, Comparison } from '../types/analysis';
import { LoadingMessage, ErrorMessage } from './RequestFeedback';
const rate = (value: number | null) => value == null ? '—' : value.toFixed(2);

export function Difficulty({ data }: { data: Analysis | null }) {
    const difficulty = data?.next_difficulty;
    if (!difficulty) return null;
    return <details className="mt-3 rounded-md border bg-gray-50 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Fixture difficulty: {difficulty.label}</summary>
        {difficulty.opponent_ppg != null && <span> · {rate(difficulty.opponent_ppg)} opponent PPG ({difficulty.opponent_games} played)</span>}
        <p className="mt-1 text-xs text-gray-600">Based on opponent points per game: High ≥ 2, Medium ≥ 1, Low &lt; 1. No rating for teams with no games or in another pool. This is not a prediction.</p>
    </details>;
}
function Snapshot({ team }: { team: Comparison }) {
    const [selected, setSelected] = useState<number | null>(null);
    const detailsId = useId();
    const match = selected === null ? null : team.form[selected];
    const resultName = { W: 'Win', D: 'Draw', L: 'Loss' };
    return <div className="rounded-md border p-4 min-w-0">
        <h3 className="font-semibold break-words">{team.team_name}</h3>
        <p className="text-sm text-gray-600 mt-1">{team.pool_name || 'Division'} · Position {team.position}</p>
        <p className="text-xs text-gray-600 mt-4 mb-2">Last five · oldest first</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={`${team.team_name} recent results`}>
            {team.form.map((m, index) => <button key={`${m.date}-${index}`} type="button"
                className={`form-badge form-${m.result || 'unknown'}`} aria-pressed={selected === index} aria-controls={detailsId}
                aria-label={`${m.result ? resultName[m.result] : 'Unplayed'}: ${m.goals_for}–${m.goals_against} vs ${m.opponent}, ${m.date}`}
                onClick={() => setSelected(selected === index ? null : index)}>{m.result || '—'}</button>)}
        </div>
        {!team.form.length && <p className="text-sm text-gray-600">No completed matches.</p>}
        {!!team.form.length && !match && <p className="mt-2 text-xs text-gray-600">Select a result for match details.</p>}
        <div id={detailsId} aria-live="polite">{match && <p className="mt-3 text-sm">{match.date} · {match.is_home ? 'Home' : 'Away'} vs {match.opponent} · <strong>{match.goals_for}–{match.goals_against}</strong></p>}</div>
    </div>;
}
export default function TeamAnalysis({ year, division, teamSlug, data, loading, error }: {
    year: string; division: string; teamSlug: string; data: Analysis | null; loading: boolean; error: string | null;
}) {
    const [totals, setTotals] = useState(false);
    const [params, setParams] = useSearchParams();
    const selected = params.get('opponent') || '';
    const { data: headToHead, loading: comparing, error: compareError } = useApi<Analysis>(selected ? `/teams/${division}/${teamSlug}/analysis?year=${year}&opponent_slug=${encodeURIComponent(selected)}` : null);
    return <section className="space-y-4" aria-label="Team comparisons">
        {loading && <LoadingMessage>Loading team stats…</LoadingMessage>}
        {error && <ErrorMessage message={error} />}
        {data && <>
            <div className="rounded-lg border bg-white p-6">
                <h2 className="text-xl font-semibold mb-4">Home &amp; away</h2>
                <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Home and away values">
                    <button type="button" className="value-toggle" aria-pressed={!totals} onClick={() => setTotals(false)}>Per game</button>
                    <button type="button" className="value-toggle" aria-pressed={totals} onClick={() => setTotals(true)}>Totals</button>
                </div>
                <MetricComparison label="Home and away" perGame={!totals} sides={(['home', 'away'] as const).map(venue => {
                    const split = data[venue];
                    return { name: venue === 'home' ? 'Home' : 'Away', values: {
                        points: split.games_played ? totals ? split.wins * 3 + split.draws : split.points_per_game : null,
                        scored: split.games_played ? totals ? split.goals_for : split.gf_per_game : null,
                        conceded: split.games_played ? totals ? split.goals_against : split.ga_per_game : null,
                    }};
                })} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

                    {(['home', 'away'] as const).map(venue => {
                        const split = data[venue];
                        return <div key={venue} className="rounded-md border p-4">
                            <h3 className="font-semibold capitalize">{venue} <span className="text-sm font-normal text-gray-600">· {split.games_played} played</span></h3>
                            {split.games_played ? <>
                                <dl className="record-grid mt-4">
                                    {([['Wins', split.wins], ['Draws', split.draws], ['Losses', split.losses]] as const).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
                                </dl>
                                <p className="mt-4 text-sm text-gray-600">{split.clean_sheets} {split.clean_sheets === 1 ? 'clean sheet' : 'clean sheets'} · {split.goals_for} scored · {split.goals_against} conceded</p>
                            </> : <p className="mt-2 text-sm text-gray-600">No completed {venue} fixtures.</p>}
                        </div>;
                    })}
                </div>
                <p className="mt-3 text-xs text-gray-600">From completed matches: 3 points for a win, 1 for a draw. League adjustments may change official totals.</p>
            </div>
            <div className="rounded-lg border bg-white p-6 space-y-4">
                <h2 className="text-xl font-semibold">Head to head</h2>
                <label htmlFor="compare-opponent" className="block text-sm font-medium">Compare with</label>
                <select id="compare-opponent" value={selected} onChange={e => { const next = new URLSearchParams(params); if(e.target.value) next.set('opponent', e.target.value); else next.delete('opponent'); setParams(next, { replace: true }); }} className="w-full rounded-md border px-3 py-2">
                    <option value="">Choose an opponent</option>
                    {data.opponents.map(team => <option key={team.team_slug} value={team.team_slug}>{team.team_name}{team.pool_name ? ` · ${team.pool_name}` : ''}</option>)}
                </select>
                {data.opponents.length === 0 && <p className="text-sm text-gray-600">No other teams available in this division.</p>}
                {comparing && <LoadingMessage>Loading comparison…</LoadingMessage>}
                {compareError && <ErrorMessage message={compareError} />}
                {headToHead?.opponent && <>
                    <p className="text-xs text-gray-600">Season ending {year} · Division {division} · This season only. Form is shown oldest first. Positions are within each pool.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Snapshot key={headToHead.team.team_slug} team={headToHead.team} /><Snapshot key={headToHead.opponent.team_slug} team={headToHead.opponent} /></div>
                    <MetricComparison label="Head to head" sides={[headToHead.team, headToHead.opponent].map(team => ({ name: team.team_name, values: { points: team.points_per_game, scored: team.gf_per_game, conceded: team.ga_per_game } }))} />
                    <h3 className="font-semibold">Meetings this season</h3>
                    {headToHead.meetings.length > 0 && <p className="text-sm text-gray-600">Scores and results are for {headToHead.team.team_name}.</p>}
                    {headToHead.meetings.length === 0 ? <p className="text-sm text-gray-600">No results between these teams this season.</p> : <ul className="divide-y">{headToHead.meetings.map((m,i) => <li key={`${m.date}-${i}`} className="py-3 flex flex-wrap justify-between gap-2 text-sm"><span>{m.date} · {m.is_home ? 'Home' : 'Away'}</span><span className="flex items-center gap-3"><strong className="text-lg tabular-nums">{m.goals_for}–{m.goals_against}</strong><span className={`form-badge form-${m.result || 'unknown'}`} aria-label={m.result === 'W' ? 'Win' : m.result === 'D' ? 'Draw' : 'Loss'}>{m.result}</span></span></li>)}</ul>}
                </>}
            </div>
        </>}
    </section>;
}

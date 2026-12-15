import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import TeamAnalysis, { Difficulty } from '../components/TeamAnalysis';
import type { TeamAnalysis as Analysis } from '../types/analysis';
import { validateResponse } from '../api/responseValidation';

const split = { games_played: 0, wins: 0, draws: 0, losses: 0, goals_for: 0, goals_against: 0, clean_sheets: 0, points_per_game: null, gf_per_game: null, ga_per_game: null };
const team = { team_name: 'A', team_slug: 'a', pool_name: null, position: 1, points_per_game: null, gf_per_game: null, ga_per_game: null, form: [] };
const data: Analysis = { team, home: split, away: split, opponents: [{ team_name: 'B', team_slug: 'b', pool_name: null }], opponent: null, meetings: [], next_difficulty: { label: 'High', opponent_ppg: 2, opponent_games: 3 } };

it('shows empty venue splits and fetches a selected head-to-head comparison', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ ...data, opponent: {...team,team_name:'B',team_slug:'b'} }), {status:200}));
    vi.stubGlobal('fetch',fetch);
    render(<MemoryRouter><TeamAnalysis year="2027" division="1" teamSlug="a" data={data} loading={false} error={null} /></MemoryRouter>);
    expect(screen.getByText('No completed home fixtures.')).toBeInTheDocument();
    expect(screen.getByText('No completed away fixtures.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    await userEvent.selectOptions(screen.getByLabelText('Compare with'),'b');
    expect(await screen.findByText('No results between these teams this season.')).toBeInTheDocument();
    expect(fetch.mock.calls.length).toBe(1);
});

it('provides an expandable difficulty explanation with sample size', async () => {
    render(<Difficulty data={data} />);
    await userEvent.click(screen.getByText('Fixture difficulty: High'));
    expect(screen.getByText(/2.00 opponent PPG \(3 played\)/)).toBeVisible();
    expect(screen.getByText(/not a prediction/)).toBeVisible();
});

it('rejects malformed analysis rates and accepts zero-game nulls', () => {
    expect(() => validateResponse('/teams/1/a/analysis?year=2027',data)).not.toThrow();
    expect(() => validateResponse('/teams/1/a/analysis?year=2027',{...data,home:{...split,points_per_game:'0'}})).toThrow(/unexpected league data/);
});

it('switches home/away comparisons between per-game values and totals', async () => {
    const populated: Analysis = { ...data, home: { ...split, games_played: 2, wins: 1, losses: 1, goals_for: 8, goals_against: 5, clean_sheets: 1, points_per_game: 1.5, gf_per_game: 4, ga_per_game: 2.5 } };
    render(<MemoryRouter><TeamAnalysis year="2027" division="1" teamSlug="a" data={populated} loading={false} error={null} /></MemoryRouter>);
    expect(screen.getByText('1.50')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Totals' }));
    expect(screen.getByText('3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Goals conceded' }));
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText(/Lower is better/)).toBeInTheDocument();
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Goals conceded' })).toHaveAttribute('aria-pressed', 'true');
});

it('opens and closes a recent result to show the match score and opponent', async () => {
    const match = { date: '2026-12-01', opponent: 'Other FC', is_home: true, goals_for: 2, goals_against: 0, result: 'W' as const, field: null };
    vi.stubGlobal('fetch',vi.fn(async () => new Response(JSON.stringify({...data, team: {...team, form: [match]}, opponent: {...team,team_name:'B',team_slug:'b'}}), { status: 200 })));
    render(<MemoryRouter initialEntries={['/?opponent=b']}><TeamAnalysis year="2027" division="1" teamSlug="a" data={data} loading={false} error={null} /></MemoryRouter>);
    const badge = await screen.findByRole('button', { name: /Win: 2–0 vs Other FC/ });
    await userEvent.click(badge);
    expect(screen.getByText(/Home vs Other FC/)).toBeInTheDocument();
    expect(badge).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(badge);
    expect(screen.queryByText(/Home vs Other FC/)).not.toBeInTheDocument();
});

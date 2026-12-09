import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then((data) => {
        if (active) setLeaderboard(data.leaderboard);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load leaderboard');
      });
    return () => { active = false; };
  }, []);

  let content;
  if (error) content = <p role="alert">Unable to load leaderboard: {error}</p>;
  else if (leaderboard === null) content = <p role="status">Loading leaderboard...</p>;
  else if (leaderboard.length === 0) content = <p>No leaderboard scores found.</p>;
  else content = <ol>{leaderboard.map((entry) => <li key={entry.rank}>{entry.teamName}: {entry.totalPoints}</li>)}</ol>;

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {content}
    </CapabilityCard>
  );
}

import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const email = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${email}`)
      .then((data) => {
        if (active) setSuggestions(data.suggestions);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load workout suggestions');
      });
    return () => { active = false; };
  }, []);

  let content;
  if (error) content = <p role="alert">Unable to load workout suggestions: {error}</p>;
  else if (suggestions === null) content = <p role="status">Loading workout suggestions...</p>;
  else if (suggestions.length === 0) content = <p>No workout suggestions found.</p>;
  else content = <ul>{suggestions.map((workout, index) => <li key={`${workout.title}-${index}`}><strong>{workout.title}</strong>{workout.reason ? `: ${workout.reason}` : ''}</li>)}</ul>;

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {content}
    </CapabilityCard>
  );
}

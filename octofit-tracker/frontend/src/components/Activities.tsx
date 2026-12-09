import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = {
  type: string;
  minutes: number;
  points: number;
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => {
        if (active) setActivities(data.activities);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load activities');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  let content;
  if (error) {
    content = <p role="alert">Unable to load activities: {error}</p>;
  } else if (activities === null) {
    content = <p role="status">Loading activities...</p>;
  } else if (activities.length === 0) {
    content = <p>No activities found.</p>;
  } else {
    content = (
      <ul>
        {activities.map((activity, index) => (
          <li key={`${activity.type}-${activity.minutes}-${index}`}>
            {activity.type}: {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    );
  }

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {content}
    </CapabilityCard>
  );
}

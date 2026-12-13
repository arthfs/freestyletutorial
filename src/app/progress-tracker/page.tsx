'use client';
import React, { useEffect, useState } from 'react';
import { getcontext } from '../context';
import { dataRequest } from '../lib/data-client';

export default function Progress() {
  const { user, loading } = getcontext();
  const [tutorials, setTutorials] = useState<string[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    dataRequest<{ ids: string[] }>('tutorials')
      .then(({ ids }) => { if (active) setTutorials(ids); })
      .catch((cause) => {
        console.error('Failed to load tutorials:', cause);
        if (active) setError(true);
      });
    return () => { active = false; };
  }, []);

  if (loading) return <main className="auth-message" role="status">Loading your progress…</main>;
  if (error) return <main className="page-shell"><p className="error-message" role="alert">Unable to load progress. Please refresh and try again.</p></main>;
  return (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <h1 className="page-title">My progress</h1>
          <p className="page-deck">Keep track of tutorials you have completed.</p>
        </div>
      </header>
      <div className="progress-list">
        {(['lower', 'upper', 'sit'] as const).map((category) => {
          const completed = user?.completed.filter((item) => item.startsWith(`${category}/`)).length ?? 0;
          const count = tutorials.filter((id) => id.startsWith(`${category}-`)).length;
          const percentage = count ? completed / count * 100 : 0;
          const visiblePercentage = Math.min(percentage, 100);
          return (
            <section className="progress-row" key={category} aria-label={`${category} tutorial progress`}>
              <h2 className="progress-category">{category[0].toUpperCase() + category.slice(1)}</h2>
              <div
                className="progress-track"
                role="progressbar"
                aria-label={`${category} tutorials completed`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(visiblePercentage)}
              >
                <div className="progress-fill" style={{ width: `${visiblePercentage}%` }} />
              </div>
              <p className="progress-value">
                {`${completed} of ${count} · ${percentage.toFixed(0)}%`}
              </p>
            </section>
          );
        })}
      </div>
    </main>
  );
}

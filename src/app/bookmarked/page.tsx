'use client'
import React, { useEffect, useState } from 'react'
import  { getcontext } from '../context'
import Link from 'next/link'
import { dataRequest } from '../lib/data-client'
import Image from 'next/image'

export default function Page() {
const {user,loading} = getcontext()
const [reference, setReference] = useState<Record<string, string>>({});
const bookmarks = user?.bookmarked ?? [];
const [error, setError] = useState(false);

useEffect(() => {
  if (!loading && user?.id) {
    const fetchBookmarks = async () => {
      try {
        const bookmarkedVideos = user.bookmarked;

        // Fetch all URLs in parallel
        const urlPromises = bookmarkedVideos.map(async (video: string) => {
          try {
            const { url } = await dataRequest<{ url: string }>('storage-media', { video, kind: 'thumbnail' });
            return url;
          } catch (error) {
            console.error(`Failed to fetch image for ${video}`, error);
            return ''; // Return empty string as fallback
          }
        });

        const urls = await Promise.all(urlPromises);
        
        // Create the mapping object
        const videoUrlMap = bookmarkedVideos.reduce((acc:Record<string,string>, video:string, index:number) => {
          acc[video] = urls[index];
          return acc;
        }, {} as Record<string, string>);

        setReference(videoUrlMap);
      } catch (error) {
        console.error('Error fetching bookmarks:', error);
        setError(true);
      }
    };

    fetchBookmarks();
  }
}, [loading, user]);

return (
  <main className="page-shell">
    <header className="page-heading">
      <div>
        <h1 className="page-title">Saved tutorials</h1>
        <p className="page-deck">The tutorials you have bookmarked for later.</p>
      </div>
    </header>
    {error && <p className="error-message" role="alert">Some saved tutorial images could not be loaded.</p>}
    {loading ? (
      <p className="notice" role="status">Loading your saved tutorials…</p>
    ) : bookmarks.length === 0 ? (
      <div className="empty-state">
        <h2 className="section-title">Nothing saved yet</h2>
        <p>Save a tutorial to find it here later.</p>
        <Link className="button-link" href="/tutorials/lower">Browse tutorials</Link>
      </div>
    ) : (
      <div className="saved-grid">
        {bookmarks.map((video) => {
          const [category, trick] = video.split("/");
          const title = trick || category;
          return (
            <article key={video} className="saved-card">
              <Link className="saved-card-link" href={`/tutorials/${video}`}>
                <div className="saved-card-media">
                  {reference[video] ? (
                    <Image
                      unoptimized
                      quality={85}
                      src={reference[video]}
                      width={600}
                      height={380}
                      alt={`${title} tutorial`}
                      onError={(event) => { event.currentTarget.style.display = "none"; }}
                    />
                  ) : (
                    <span className="tutorial-card-placeholder">Tutorial video</span>
                  )}
                </div>
                <div className="saved-card-copy">
                  <p className="tutorial-card-note">{category}</p>
                  <h2 className="saved-card-title">
                    {title.charAt(0).toUpperCase() + title.slice(1)}
                  </h2>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    )}
  </main>
);

 
}
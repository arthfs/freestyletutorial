"use client";

import { notFound } from "next/navigation";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { styled, alpha } from '@mui/material/styles';
import { Button } from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import { getcontext } from "@/app/context";
import { dataRequest } from "@/app/lib/data-client";
import type { Profile, TutorialComment } from "@/app/lib/data-types";
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import Menu, { MenuProps } from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Image from "next/image";
import { useSession } from "next-auth/react";
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

interface Comment extends TutorialComment {
  editing: boolean;
}

const StyledMenu = styled((props: MenuProps) => (
  <Menu
    elevation={0}
    anchorOrigin={{
      vertical: 'bottom',
      horizontal: 'right',
    }}
    transformOrigin={{
      vertical: 'top',
      horizontal: 'right',
    }}
    {...props}
  />
))(({ theme }) => ({
  '& .MuiPaper-root': {
    borderRadius: 0,
    marginTop: theme.spacing(1),
    minWidth: 180,
    color: 'rgb(55, 65, 81)',
    boxShadow: 'none',
    '& .MuiMenu-list': {
      padding: '4px 0',
    },
    '& .MuiMenuItem-root': {
      '& .MuiSvgIcon-root': {
        fontSize: 18,
        color: theme.palette.text.secondary,
        marginRight: theme.spacing(1.5),
      },
      '&:active': {
        backgroundColor: alpha(
          theme.palette.primary.main,
          theme.palette.action.selectedOpacity,
        ),
      },
    },
    ...theme.applyStyles('dark', {
      color: theme.palette.grey[300],
    }),
  },
}));

export default function TutorialClient({ params }: { params: Promise<{ dynamic?: string[] }> }) {
  const [resolvedParams, setResolvedParams] = useState<{ dynamic?: string[] } | null>(null);
 
  useEffect(() => {
    params.then((resolved) => {
      setResolvedParams(resolved);
    });
  }, [params]);

  if (!resolvedParams) {
    return <div>Loading...</div>;
  }

 

  if (!resolvedParams.dynamic || resolvedParams.dynamic.length > 2) {
    notFound();
  }

  const tutorialType = resolvedParams.dynamic[0];

  if (!["lower", "upper", "sit"].includes(tutorialType)) {
    notFound();
  }

  if (resolvedParams.dynamic.length === 1) {
    return (
      <main className="page-shell">
        <div className="page-heading">
          <div>
            <h1 className="page-title">
              {tutorialType.slice(0, 1).toUpperCase() + tutorialType.slice(1)} tricks
            </h1>
            <p className="page-deck">Choose a tutorial to get started.</p>
          </div>
        </div>
        <nav className="category-tabs" aria-label="Tutorial categories">
          {["lower", "upper", "sit"].map((category) => (
            <Link
              key={category}
              href={`/tutorials/${category}`}
              aria-current={category === tutorialType ? "page" : undefined}
            >
              {category[0].toUpperCase() + category.slice(1)}
            </Link>
          ))}
        </nav>
        <TricksGrid tutorialType={tutorialType} />
      </main>
    );
  }

  if (resolvedParams.dynamic.length === 2) {
    const videoName = resolvedParams.dynamic[1].replace("%20"," ");
    return (
      <div>
        <Tutorial_page tutorial={videoName} path={resolvedParams!.dynamic.join('/')} />
      </div>
    );
  }

  notFound();
}

function TricksGrid({ tutorialType }: { tutorialType: string }) {
  const [tricks, setTricks] = useState<{name: string; url: string}[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchTricks = async () => {
      try {
        const result = await dataRequest<{ tricks: { name: string; url: string }[] }>('storage-list', { category: tutorialType });
        if (active) setTricks(result.tricks);
      } catch (cause) {
        console.error('Failed to load tutorials:', cause);
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchTricks();
    return () => { active = false; };
  }, [tutorialType]);

  return (
    <>
      {error && <p className="error-message" role="alert">Unable to load tutorials. Please refresh and try again.</p>}
      {loading ? (
        <p className="notice" role="status">Loading tutorials…</p>
      ) : tricks.length === 0 && !error ? (
        <div className="empty-state">
          <h2 className="section-title">No tutorials here yet</h2>
          <p>Try another category or check back later.</p>
        </div>
      ) : (
        <div className="tutorial-grid">
          {tricks.map((video) => (
            <article key={video.name} className="tutorial-card">
              <Link className="tutorial-card-link" href={`/tutorials/${tutorialType}/${video.name}`}>
                <div className="tutorial-card-media">
                  {video.url ? (
                    <Image
                      unoptimized
                      src={video.url}
                      width={600}
                      height={380}
                      alt={`${video.name} tutorial`}
                      quality={80}
                      onError={(event) => { event.currentTarget.style.display = "none"; }}
                    />
                  ) : (
                    <span className="tutorial-card-placeholder">Tutorial video</span>
                  )}
                </div>
                <div className="tutorial-card-copy">
                  <h2 className="tutorial-card-title">
                    {video.name.charAt(0).toUpperCase() + video.name.slice(1)}
                  </h2>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Tutorial_page({ tutorial, path }: { tutorial: string, path: string }) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [selectedComment, setSelectedComment] = useState<Comment | null>(null);
  const open = Boolean(anchorEl);
  
  const handleClick = (event: React.MouseEvent<HTMLElement>, comment: Comment) => {
    setAnchorEl(event.currentTarget);
    setSelectedComment(comment);
  };
  
  const handleClose = () => {
    setAnchorEl(null);
  };

  const pathname = path;
  const tutorial_type = path.split('/')[0].slice(0, 1).toUpperCase() + path.split('/')[0].slice(1);
  const [comment, setComment] = useState('');

  const [url, setUrl] = useState('');
  const [isPortrait, setIsPortrait] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resumeRef = useRef<{ time: number; playing: boolean } | null>(null);
  const lastVideoError = useRef(0);
  
  const [data, setData] = useState<{
    likes: number;
    comments: Comment[];
  }>({
    likes: 0,
    comments: [],
  });

  const { user, loading, setUser } = getcontext();
  const { status } = useSession();
  const [editing, setEditing] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [dataError, setDataError] = useState(false);

  const updateEditing = (newValue: string) => { setEditing(newValue) };
  
  const video_name = pathname.replace("%20"," ");

  const refreshVideo = useCallback(async () => {
    try {
      const { url: nextUrl } = await dataRequest<{ url: string }>('storage-media', { video: video_name, kind: 'video' });
      if (videoRef.current) {
        resumeRef.current = { time: videoRef.current.currentTime, playing: !videoRef.current.paused };
      }
      setUrl(nextUrl);
    } catch (error) {
      console.error("Failed to refresh video:", error);
      setDataError(true);
    }
  }, [video_name]);

  const updatelike = async (field: 'liked' | 'bookmarked' | 'completed') => {
    try {
      const result = await dataRequest<{ profile: Profile; likes: number }>('toggle', { field, video: video_name });
      setUser(result.profile);
      setData((previous) => ({ ...previous, likes: result.likes }));
    } catch (error) {
      console.error("Failed to update tutorial:", error);
      setDataError(true);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const value = await dataRequest<{ likes: number; comments: TutorialComment[] }>('tutorial', { video: pathname.replace("%20", " ") });
        const { url: videourl } = await dataRequest<{ url: string }>('storage-media', { video: pathname.replace("%20", " "), kind: 'video' });
        if (active) {
          const nextComments = value.comments.map((item) => ({ ...item, editing: false }));
          setData({ likes: value.likes, comments: nextComments });
          setComments(nextComments);
          setUrl(videourl);
        }
      } catch (error) {
        console.error("Failed to load tutorial:", error);
        if (active) setDataError(true);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [pathname]);

  useEffect(() => {
    const interval = window.setInterval(() => { void refreshVideo(); }, 12 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [refreshVideo]);

  const handleEditComment = (comment: Comment) => {
    // Set the editing text to the current comment text
    setEditing(comment.comment);
    
    // Update the comments array to set editing: true for this comment
    setComments(prevComments => prevComments.map(c => 
      c.id === comment.id ? { ...c, editing: true } : { ...c, editing: false }
    ));
    
    // Close the menu
    handleClose();
  };

  const handleCancelEdit = (comment: Comment) => {
    setComments(prevComments => prevComments.map(c => 
      c.id === comment.id ? { ...c, editing: false } : c
    ));
    setEditing(''); // Clear the editing text
  };

  const handleUpdateComment = async (comment: Comment) => {
    try {
      await dataRequest('comment-edit', { video: video_name, commentId: comment.id, comment: editing });
      
      // Update local state only - don't refetch everything
      setComments(prevComments => prevComments.map(c => 
        c.id === comment.id ? { ...c, comment: editing, editing: false } : c
      ));
      
      // Also update the data.comments to keep them in sync
      setData(prevData => ({
        ...prevData,
        comments: prevData.comments.map(c => 
          c.id === comment.id ? { ...c, comment: editing, editing: false } : c
        )
      }));
      
      setEditing(''); 
    } catch (e) {
      console.error("Error updating comment:", e);
      setDataError(true);
    }
  };

  const handleDeleteComment = async (comment: Comment) => {
    try {
      await dataRequest('comment-delete', { video: video_name, commentId: comment.id });
      
      // Update local state instead of refetching
      setComments(prevComments => prevComments.filter(c => c.id !== comment.id));
      setData(prevData => ({
        ...prevData,
        comments: prevData.comments.filter(c => c.id !== comment.id)
      }));
      
      handleClose();
    } catch (e) {
      console.error("Error deleting comment:", e);
      setDataError(true);
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return; // Don't add empty comments
    
    try {
      const result = await dataRequest<{ comment: TutorialComment }>('comment-add', { video: video_name, comment });
      const newComment = { ...result.comment, editing: false };
      
      setComments(prevComments => [...prevComments, newComment]);
      setData(prevData => ({
        ...prevData,
        comments: [...prevData.comments, newComment]
      }));
      
      setComment(''); // This won't trigger a refetch anymore
      
    } catch (e) {
      console.error("Error adding comment:", e);
      setDataError(true);
    }
  };

  if (loading || status.localeCompare('loading') == 0) {
    return <div>Loading user...</div>;
  }
  if (!user) return <div>Please sign in to view this content.</div>;

  // Handle no user
//  if ((!user || !user.id)&& !loading) {
//    return <div>Please sign in to view this content.</div>;
 // }

  const liked = user.liked.includes(video_name);
  const bookmarked = user.bookmarked.includes(video_name);
  const completed = user.completed.includes(video_name);

  return (
    <main className="page-shell lesson-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        {" / "}
        <Link href={`/tutorials/${path.split("/")[0]}`}>
          {tutorial_type} tutorials
        </Link>
      </nav>
      <header className="page-heading lesson-heading">
        <div>
          <h1 className="page-title">
            {tutorial.charAt(0).toUpperCase() + tutorial.slice(1)}
          </h1>
        </div>
      </header>
      {dataError && (
        <p className="error-message" role="alert">
          Unable to complete the request. Please try again.
        </p>
      )}

      <div className="lesson-layout">
        <aside className="lesson-rail" aria-label="The video contains three steps">
          {[1, 2, 3].map((step) => (
            <div className="lesson-rail-key" key={step}>
              STEP
              <strong>{String(step).padStart(2, "0")}</strong>
            </div>
          ))}
        </aside>

        <section className="lesson-main" aria-label="Tutorial video and actions">
          {url ? (
            <video
              className={`lesson-video${isPortrait ? " lesson-video-portrait" : ""}`}
              ref={videoRef}
              controls
              playsInline
              src={url}
              aria-label={`${tutorial} tutorial video`}
              onLoadedMetadata={(event) => {
                const video = event.currentTarget;
                setIsPortrait(video.videoHeight > video.videoWidth);
                const resume = resumeRef.current;
                if (resume && videoRef.current) {
                  videoRef.current.currentTime = resume.time;
                  if (resume.playing) {
                    void videoRef.current.play().catch((error) => console.error("Failed to resume video:", error));
                  }
                  resumeRef.current = null;
                }
              }}
              onError={() => {
                if (Date.now() - lastVideoError.current > 30_000) {
                  lastVideoError.current = Date.now();
                  void refreshVideo();
                } else {
                  setDataError(true);
                }
              }}
            />
          ) : (
            <div className="lesson-media-empty" role="status">
              <p>Loading tutorial video…</p>
            </div>
          )}
          <div className="lesson-toolbar">
            <span className="lesson-like-count" aria-live="polite">
              {data.likes} {data.likes === 1 ? "like" : "likes"}
            </span>
            <div className="lesson-actions">
              <button
                className="lesson-action"
                type="button"
                aria-label={liked ? "Unlike tutorial" : "Like tutorial"}
                aria-pressed={liked}
                onClick={() => void updatelike("liked")}
              >
                {liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                <span>Like</span>
              </button>
              <button
                className="lesson-action"
                type="button"
                aria-label={bookmarked ? "Remove saved tutorial" : "Save tutorial"}
                aria-pressed={bookmarked}
                onClick={() => void updatelike("bookmarked")}
              >
                {bookmarked ? <BookmarkIcon /> : <BookmarkBorderIcon />}
                <span>{bookmarked ? "Saved" : "Save"}</span>
              </button>
              <button
                className="lesson-action"
                type="button"
                aria-label={completed ? "Mark tutorial incomplete" : "Mark tutorial complete"}
                aria-pressed={completed}
                onClick={() => void updatelike("completed")}
              >
                {completed ? <CheckCircleIcon /> : <CheckCircleOutlineIcon />}
                <span>{completed ? "Completed" : "Complete"}</span>
              </button>
            </div>
          </div>
        </section>

        <aside className="lesson-sidebar">
          <h2>One video, three steps</h2>
          <p>All three steps are explained in the video. Watch and replay at your own pace.</p>
          <div className="lesson-sidebar-links">
            <Link className="button-link" href={`/tutorials/${path.split("/")[0]}`}>
              More {tutorial_type.toLowerCase()} tutorials
            </Link>
            <Link className="button-link" href="/progress-tracker">Your progress</Link>
          </div>
        </aside>
      </div>

      <section className="comment-section" aria-labelledby="comments-heading">
        <div className="comment-section-heading">
          <h2 id="comments-heading">Comments ({comments.length})</h2>
        </div>
        {comments.length === 0 ? (
          <p className="empty-state">No comments yet. Add the first note.</p>
        ) : (
          <ul className="comments-list">
            {comments.map((c) => (
              <li key={c.id} className="comment-entry">
                <div className="comment-head">
                  <span className="comment-author">{`@${c.commenter}`}</span>
                  {c.canEdit && !c.editing && (
                    <Button
                      id={`comment-menu-button-${c.id}`}
                      aria-controls={open && selectedComment?.id === c.id ? `comment-menu-${c.id}` : undefined}
                      aria-haspopup="true"
                      aria-expanded={open && selectedComment?.id === c.id}
                      aria-label={`Options for comment by ${c.commenter}`}
                      onClick={(event) => handleClick(event, c)}
                    >
                      <MoreVertIcon />
                    </Button>
                  )}
                </div>
                {c.editing ? (
                  <div className="comment-edit">
                    <label className="field-label" htmlFor={`edit-comment-${c.id}`}>
                      Edit your comment
                    </label>
                    <textarea
                      className="field"
                      id={`edit-comment-${c.id}`}
                      value={editing}
                      onChange={(event) => updateEditing(event.target.value)}
                      autoFocus
                    />
                    <div className="lesson-actions">
                      <Button className="button" onClick={() => handleCancelEdit(c)}>Cancel</Button>
                      <Button className="button button-primary" onClick={() => void handleUpdateComment(c)}>Update</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="comment-body">{c.comment}</p>
                    <time className="comment-date">{c.date}</time>
                  </>
                )}
                <StyledMenu
                  id={`comment-menu-${c.id}`}
                  MenuListProps={{ "aria-labelledby": `comment-menu-button-${c.id}` }}
                  anchorEl={anchorEl}
                  open={open && selectedComment?.id === c.id}
                  onClose={handleClose}
                >
                  <MenuItem onClick={() => handleEditComment(c)} disableRipple>
                    <EditIcon /> Edit
                  </MenuItem>
                  <MenuItem onClick={() => void handleDeleteComment(c)}>
                    <DeleteIcon /> Delete
                  </MenuItem>
                </StyledMenu>
              </li>
            ))}
          </ul>
        )}
        <form
          className="comment-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void handleAddComment();
          }}
        >
          <label className="field-label" htmlFor="new-comment">Add a comment</label>
          <textarea
            className="comment-input"
            id="new-comment"
            placeholder="Write a comment…"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <Button className="button button-primary" type="submit" disabled={!comment.trim()}>
            Comment
          </Button>
        </form>
      </section>
    </main>
  );
}
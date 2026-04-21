import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  getReviews, postReview,
  getReplies, postReply,
  toggleLike, deleteReview, flagReview,
} from '../utils/reviewsApi';

// ── Star rating display ───────────────────────────────────────────────────────
function Stars({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange && onChange(n)}
          onMouseEnter={() => onChange && setHovered(n)}
          onMouseLeave={() => onChange && setHovered(0)}
          className="text-xl leading-none bg-transparent border-none cursor-pointer p-0"
        >
          <span className={(hovered || value) >= n ? 'text-amber-400' : 'text-gray-300'}>★</span>
        </button>
      ))}
    </div>
  );
}

// ── Single reply row ──────────────────────────────────────────────────────────
function ReplyRow({ reply }) {
  return (
    <div className="ml-6 pl-4 border-l-2 border-[#e0ddd8] py-1.5">
      <span className="text-[11px] font-sans font-medium text-[#1a1a1a]">{reply.userName}</span>
      <span className="text-[11px] font-sans text-[#8a8a8a] ml-2">
        {new Date(reply.createdAt).toLocaleDateString()}
      </span>
      <p className="text-xs font-sans text-[#4a4a4a] mt-0.5">{reply.text}</p>
    </div>
  );
}

// ── Single review card ────────────────────────────────────────────────────────
function ReviewCard({ review, currentUser, onLike, onReplyPosted, onDelete, onFlag }) {
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText]       = useState('');
  const [replies, setReplies]           = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [showReplies, setShowReplies]   = useState(false);
  const [submitting, setSubmitting]     = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
  const isOwner = currentUser?._id === review.userId || currentUser?.id === review.userId;

  const loadReplies = async () => {
    setLoadingReplies(true);
    try {
      const data = await getReplies(review._id);
      setReplies(data);
      setShowReplies(true);
    } catch {
      toast.error('Could not load replies');
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      const newReply = await postReply(review._id, replyText.trim());
      setReplies((prev) => [...prev, newReply]);
      setReplyText('');
      setShowReplyBox(false);
      setShowReplies(true);
      onReplyPosted?.();
      toast.success('Reply posted!');
    } catch {
      toast.error('Could not post reply. Are you logged in?');
    } finally {
      setSubmitting(false);
    }
  };

  const likedByMe = currentUser &&
    Array.isArray(review.likes) &&
    review.likes.includes(currentUser._id || currentUser.id);

  return (
    <div className="bg-white border border-[#e0ddd8] p-5 rounded-sm">
      {/* Header row */}
      <div className="flex items-start justify-between mb-2">
        <div>
          <span className="text-sm font-sans font-medium text-[#1a1a1a]">{review.userName}</span>
          <span className="text-[11px] font-sans text-[#8a8a8a] ml-3">
            {new Date(review.createdAt).toLocaleDateString()}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Stars value={review.rating} />
          {/* Admin controls */}
          {isAdmin && (
            <div className="flex gap-2 ml-2">
              <button
                onClick={() => onFlag(review._id)}
                className="text-[10px] tracking-wide uppercase font-sans text-amber-600 hover:text-amber-800 bg-transparent border-none cursor-pointer"
              >
                Flag
              </button>
              <button
                onClick={() => onDelete(review._id)}
                className="text-[10px] tracking-wide uppercase font-sans text-red-500 hover:text-red-700 bg-transparent border-none cursor-pointer"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Review text */}
      <p className="text-sm font-sans text-[#4a4a4a] leading-relaxed mb-3">{review.text}</p>

      {/* Action row */}
      <div className="flex items-center gap-5">
        {/* Like button */}
        <button
          onClick={() => onLike(review._id)}
          className={`flex items-center gap-1.5 text-[11px] font-sans bg-transparent border-none cursor-pointer transition-colors
            ${likedByMe ? 'text-red-500' : 'text-[#8a8a8a] hover:text-red-400'}`}
        >
          <span>{likedByMe ? '❤️' : '🤍'}</span>
          <span>{Array.isArray(review.likes) ? review.likes.length : 0}</span>
        </button>

        {/* Toggle replies */}
        <button
          onClick={showReplies ? () => setShowReplies(false) : loadReplies}
          className="text-[11px] font-sans text-[#8a8a8a] hover:text-[#1a1a1a] bg-transparent border-none cursor-pointer"
        >
          {loadingReplies ? 'Loading…' : showReplies ? 'Hide replies' : `Replies (${review.replyCount || 0})`}
        </button>

        {/* Write a reply */}
        {currentUser && (
          <button
            onClick={() => setShowReplyBox((v) => !v)}
            className="text-[11px] font-sans text-[#8a8a8a] hover:text-[#1a1a1a] bg-transparent border-none cursor-pointer"
          >
            {showReplyBox ? 'Cancel' : 'Reply'}
          </button>
        )}
      </div>

      {/* Reply list */}
      {showReplies && replies.length > 0 && (
        <div className="mt-3 space-y-1">
          {replies.map((r) => <ReplyRow key={r._id} reply={r} />)}
        </div>
      )}

      {/* Reply input */}
      {showReplyBox && (
        <form onSubmit={handleReplySubmit} className="mt-3 flex gap-2">
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply…"
            className="flex-1 border border-[#e0ddd8] px-3 py-1.5 text-sm font-sans text-[#1a1a1a] bg-white outline-none focus:border-[#1a1a1a]"
          />
          <button
            type="submit"
            disabled={submitting || !replyText.trim()}
            className="px-4 py-1.5 bg-[#1a1a1a] text-white text-[11px] tracking-wide uppercase font-sans border-none cursor-pointer hover:bg-[#4a4a4a] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? '…' : 'Post'}
          </button>
        </form>
      )}
    </div>
  );
}

// ── Main ReviewsSection component ─────────────────────────────────────────────
export default function ReviewsSection({ productId }) {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [reviews, setReviews]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [rating, setRating]       = useState(0);
  const [text, setText]           = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ── Fetch reviews on mount ────────────────────────────────────────────────
  const fetchReviews = useCallback(async () => {
    try {
      const data = await getReviews(productId);
      setReviews(data);
    } catch {
      // Silent fail — reviews are a non-critical feature
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  // ── Real-time: add new reviews instantly without page refresh ─────────────
  useEffect(() => {
    if (!socket) return;

    const handleNewReview = (newReview) => {
      // Only add to list if it belongs to this product
      if (newReview.productId === productId || newReview.productId?.toString() === productId) {
        setReviews((prev) => {
          // Avoid duplicate if user just posted and socket also fires
          if (prev.some((r) => r._id === newReview._id)) return prev;
          return [newReview, ...prev];
        });
      }
    };

    socket.on('review:new', handleNewReview);
    return () => socket.off('review:new', handleNewReview);
  }, [socket, productId]);

  // ── Submit new review ─────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to leave a review'); return; }
    if (rating === 0) { toast.error('Please select a star rating'); return; }
    if (!text.trim()) { toast.error('Review text cannot be empty'); return; }

    setSubmitting(true);
    try {
      await postReview(productId, rating, text.trim());
      setRating(0);
      setText('');
      toast.success('Review posted!');
      // The socket broadcast will add it to the list in real-time
    } catch (err) {
      if (err.response?.status === 401) {
        toast.error('Session expired. Please log in again.');
      } else {
        toast.error(err?.response?.data?.message || 'Could not post review');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ── Like toggle ───────────────────────────────────────────────────────────
  const handleLike = async (reviewId) => {
    if (!user) { toast.error('Please log in to like reviews'); return; }
    try {
      const result = await toggleLike(reviewId);
      setReviews((prev) =>
        prev.map((r) => {
          if (r._id !== reviewId) return r;
          // Update the likes array in local state
          const userId = user._id || user.id;
          const alreadyLiked = Array.isArray(r.likes) && r.likes.includes(userId);
          return {
            ...r,
            likes: alreadyLiked
              ? r.likes.filter((id) => id !== userId)
              : [...(r.likes || []), userId],
          };
        })
      );
    } catch (err) {
      if (err.response?.status === 401) {
        toast.error('Session expired. Please log in again.');
        // Optionally, trigger logout
        // logout(); // if you have access to logout function
      } else {
        toast.error('Could not update like');
      }
    }
  };

  // ── Admin: delete review ──────────────────────────────────────────────────
  const handleDelete = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await deleteReview(reviewId);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      toast.success('Review deleted');
    } catch {
      toast.error('Could not delete review');
    }
  };

  // ── Admin: flag review ────────────────────────────────────────────────────
  const handleFlag = async (reviewId) => {
    try {
      await flagReview(reviewId);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      toast.success('Review flagged and hidden');
    } catch {
      toast.error('Could not flag review');
    }
  };

  // ── Average rating ────────────────────────────────────────────────────────
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <section className="mt-16 mb-16">
      <div className="flex items-baseline gap-4 mb-8">
        <h2 className="font-serif text-[28px] font-light text-[#1a1a1a]">Reviews</h2>
        {avgRating && (
          <span className="text-sm font-sans text-[#8a8a8a]">
            {avgRating} ★ · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </span>
        )}
      </div>

      {/* ── Write a review ── */}
      {user ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#e0ddd8] p-6 mb-8"
        >
          <p className="label-sm mb-3">Write a review</p>
          <div className="mb-3">
            <Stars value={rating} onChange={setRating} />
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your experience with this tea…"
            rows={3}
            className="w-full border border-[#e0ddd8] p-3 text-sm font-sans text-[#1a1a1a] bg-white outline-none focus:border-[#1a1a1a] resize-none mb-3"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 bg-[#1a1a1a] text-white text-[11px] tracking-[2px] uppercase font-sans border-none cursor-pointer hover:bg-[#4a4a4a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Posting…' : 'Post Review'}
          </button>
        </form>
      ) : (
        <p className="text-sm font-sans text-[#8a8a8a] mb-8">
          <a href="/login" className="underline text-[#1a1a1a]">Log in</a> to leave a review.
        </p>
      )}

      {/* ── Reviews list ── */}
      {loading ? (
        <p className="text-sm font-sans text-[#8a8a8a]">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm font-sans text-[#8a8a8a]">
          No reviews yet. Be the first to share your experience!
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              currentUser={user}
              onLike={handleLike}
              onReplyPosted={fetchReviews}
              onDelete={handleDelete}
              onFlag={handleFlag}
            />
          ))}
        </div>
      )}
    </section>
  );
}

import axios from 'axios';

// NestJS API ka instance
const nestApi = axios.create({
  baseURL: process.env.REACT_APP_NESTJS_URL || 'http://localhost:4000',
});

// Request Interceptor: Har request ke sath token bhejne ke liye
nestApi.interceptors.request.use(
  (config) => {
    // 1. Check karen ke aapne login ke waqt token isi naam ('token') se save kiya tha?
    const token = localStorage.getItem('token'); 
    
    if (token) {
      // Token ko header mein attach karna
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn("No token found in localStorage!");
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ── Reviews ──────────────────────────────────────────────────────────────────

export const getReviews = (productId) =>
  nestApi.get(`/reviews/${productId}`).then((r) => r.data);

// POST request mein data sahi tarah bhejna
export const postReview = (productId, rating, text) =>
  nestApi.post('/reviews', { productId, rating, text }).then((r) => r.data);

export const deleteReview = (reviewId) =>
  nestApi.delete(`/reviews/${reviewId}`).then((r) => r.data);

export const flagReview = (reviewId) =>
  nestApi.patch(`/reviews/${reviewId}/flag`).then((r) => r.data);

// ── Replies ───────────────────────────────────────────────────────────────────

export const getReplies = (reviewId) =>
  nestApi.get(`/replies/${reviewId}`).then((r) => r.data);

export const postReply = (reviewId, text) =>
  nestApi.post('/replies', { reviewId, text }).then((r) => r.data);

// ── Likes ─────────────────────────────────────────────────────────────────────

export const toggleLike = (reviewId) =>
  nestApi.post(`/likes/${reviewId}`).then((r) => r.data);

export default nestApi;
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const NESTJS_URL = process.env.REACT_APP_NESTJS_URL || 'http://localhost:4000';

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Prefer token from user object (set by AuthContext on login),
    // fall back to localStorage for page-refresh scenarios.
    const token = (user && (user.token || localStorage.getItem('token'))) || localStorage.getItem('token');

    // Disconnect any stale socket before creating a new one
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    // If unauthenticated, do not connect socket (avoids invalid JWT connection logs)
    if (!token) {
      setIsConnected(false);
      return;
    }

    // Connect to NestJS Socket.IO server
    // Pass JWT in auth so the gateway can identify this user
    socketRef.current = io(NESTJS_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // ── Global notification listeners ────────────────────────────────────

    // Broadcast: someone posted a new review — show to all users
    // Components that need to update their review list can listen via useSocket()
    socket.on('review:new', (review) => {
      toast.info(`⭐ ${review.userName} just left a review!`, {
        autoClose: 4000,
        toastId: `review-new-${review._id}`, // prevent duplicates
      });
    });

    // Direct: someone replied to MY review
    socket.on('reply:new', (data) => {
      toast.success(`💬 ${data.message}`, { autoClose: 5000 });
    });

    // Direct: someone liked MY review
    socket.on('review:liked', (data) => {
      toast.success(`❤️ ${data.message}`, { autoClose: 5000 });
    });

    // Direct: admin moderated my review
    socket.on('review:moderated', (data) => {
      toast.warning(`🛡️ ${data.message}`, { autoClose: 6000 });
    });

    // Bonus: product price/stock updated for a product I reviewed
    socket.on('product:updated', (data) => {
      toast.info(`🛒 ${data.message}`, { autoClose: 5000 });
    });

    return () => {
      socket.off('review:new');
      socket.off('reply:new');
      socket.off('review:liked');
      socket.off('review:moderated');
      socket.off('product:updated');
      socket.disconnect();
    };
  }, [user]); // Reconnect whenever the logged-in user changes

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

// Hook for components that need to listen to specific socket events
export const useSocket = () => useContext(SocketContext);

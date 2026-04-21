import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

/**
 * HOW REAL-TIME WORKS:
 *
 * 1. When a user opens the app, the React frontend connects to Socket.IO
 *    and sends their JWT token in the auth handshake.
 *
 * 2. This gateway verifies the token and records:
 *      userSocketMap[userId] = socketId
 *    So we always know which socket belongs to which user.
 *
 * 3. When a review is posted → emit 'review:new' to ALL sockets (broadcast).
 * 4. When a reply is posted → emit 'reply:new' to ONLY the review owner's socket.
 * 5. When a review is liked → emit 'review:liked' to ONLY the review author's socket.
 * 6. Admin flag/delete → emit 'review:moderated' to ONLY the review author's socket.
 */
@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      // Dynamic origin handling via config is more robust
      callback(null, true);
    },
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Maps userId (string) → socketId (string)
  private userSocketMap: Map<string, string> = new Map();

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // ─── lifecycle ────────────────────────────────────────────────

  handleConnection(client: Socket) {
    try {
      // Frontend must pass: socket = io('http://localhost:4000', { auth: { token } })
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization as string)?.replace('Bearer ', '');

      if (!token) {
        // Guest connection - allow but no userId mapping
        console.log(`Guest socket connected: ${client.id}`);
        return;
      }

      const payload = this.jwtService.verify<{ id: string; role: string }>(token, {
        secret: this.configService.get<string>('JWT_SECRET') || 'fallback_secret',
      });

      // Store mapping: userId → socketId
      this.userSocketMap.set(payload.id, client.id);
      // Also store on socket data so we can clean up on disconnect
      client.data.userId = payload.id;

      console.log(`User ${payload.id} connected via socket ${client.id}`);
    } catch (err) {
      console.log(`Socket connected without valid JWT: ${client.id}`);
      client.emit('socket:error', 'Invalid auth token');
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      this.userSocketMap.delete(userId);
      console.log(`User ${userId} disconnected`);
    }
  }

  // ─── emit helpers (called by other services) ─────────────────

  /**
   * Broadcast to ALL connected clients.
   * Used when a new review is posted.
   */
  broadcastNewReview(review: any) {
    this.server.emit('review:new', review);
  }

  /**
   * Emit only to a specific user by their userId.
   * Used for replies and likes.
   */
  notifyUser(userId: string, event: string, payload: any) {
    const socketId = this.userSocketMap.get(userId);
    if (socketId) {
      this.server.to(socketId).emit(event, payload);
    }
    // If user is offline we just skip — no queue needed for this hackathon
  }

  /**
   * Notify all users who reviewed a product.
   * Used for product price/stock updates (bonus feature).
   */
  notifyMultipleUsers(userIds: string[], event: string, payload: any) {
    userIds.forEach(uid => this.notifyUser(uid, event, payload));
  }
}

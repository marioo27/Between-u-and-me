import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { normalizeDeviceId } from './device.js';
import { allowRoomEntry } from './rateLimit.js';
import {
  addSeat,
  claimSeats,
  createRoom,
  gameAction,
  getRoom,
  isHostSocket,
  joinRoom,
  leaveSocket,
  publicState,
  removeSeat,
  renameSeat,
  reorderSeats,
  setSeats,
  startGame,
} from './rooms.js';
import type { GameId, ImpostorSetup } from './types.js';

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const CORS_ORIGIN_RAW = process.env.CORS_ORIGIN?.trim();

if (IS_PROD && (!CORS_ORIGIN_RAW || CORS_ORIGIN_RAW === '*')) {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'cors_misconfigured',
      message: 'CORS_ORIGIN must be set to explicit origin(s) in production',
    }),
  );
  process.exit(1);
}

const CORS_ORIGIN = CORS_ORIGIN_RAW && CORS_ORIGIN_RAW.length > 0 ? CORS_ORIGIN_RAW : '*';
const corsOrigin =
  CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map((s) => s.trim());

function securityLog(
  level: 'info' | 'warn',
  event: string,
  fields: Record<string, unknown> = {},
): void {
  const line = JSON.stringify({
    level,
    event,
    ts: new Date().toISOString(),
    ...fields,
  });
  if (level === 'warn') console.warn(line);
  else console.info(line);
}

/** Prefer leftmost X-Forwarded-For hop (Render/proxy); fall back to socket address. */
function clientKey(socket: {
  handshake: { address?: string; headers?: Record<string, string | string[] | undefined> };
}): string {
  const fwd = socket.handshake.headers?.['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',')[0]!.trim() || 'unknown';
  }
  return socket.handshake.address ?? 'unknown';
}

const app = express();
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'between-u-and-me-api' });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: corsOrigin },
});

function emitRoom(code: string): void {
  const room = getRoom(code);
  if (!room) return;
  for (const socketId of room.connectedSocketIds) {
    const sock = io.sockets.sockets.get(socketId);
    if (sock) {
      sock.emit('room:state', publicState(room, socketId));
    }
  }
}

function requireDevice(payload: { deviceId?: string } | undefined): string {
  return normalizeDeviceId(payload?.deviceId);
}

function assertRoomEntry(socket: { handshake: { address?: string } }): void {
  const key = clientKey(socket);
  if (!allowRoomEntry(key)) {
    securityLog('warn', 'rate_limited', { ip: key });
    throw new Error('Rate limited');
  }
}

io.on('connection', (socket) => {
  socket.on(
    'room:create',
    (
      payload: { game?: GameId; deviceId?: string; resumeToken?: string },
      ack?: (r: unknown) => void,
    ) => {
      try {
        assertRoomEntry(socket);
        const game = payload?.game;
        if (game !== 'nhie' && game !== 'impostor' && game !== 'whoami') {
          throw new Error('Invalid game');
        }
        const deviceId = requireDevice(payload);
        const { room, resumeToken } = createRoom(game, socket.id, deviceId);
        void socket.join(room.code);
        const state = publicState(room, socket.id);
        ack?.({ ok: true, state, resumeToken });
        socket.emit('room:state', state);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        securityLog('warn', 'room_create_fail', {
          ip: clientKey(socket),
          error: message,
        });
        ack?.({ ok: false, error: message });
        socket.emit('room:error', { message });
      }
    },
  );

  socket.on(
    'room:join',
    (
      payload: { code?: string; deviceId?: string; resumeToken?: string },
      ack?: (r: unknown) => void,
    ) => {
      try {
        assertRoomEntry(socket);
        const code = String(payload?.code ?? '')
          .trim()
          .toUpperCase();
        const deviceId = requireDevice(payload);
        const { room, resumeToken } = joinRoom(
          code,
          socket.id,
          deviceId,
          payload?.resumeToken,
        );
        void socket.join(room.code);
        emitRoom(room.code);
        ack?.({ ok: true, state: publicState(room, socket.id), resumeToken });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        securityLog('warn', 'room_join_fail', {
          ip: clientKey(socket),
          code: String(payload?.code ?? '')
            .trim()
            .toUpperCase()
            .slice(0, 8),
          error: message,
        });
        ack?.({ ok: false, error: message });
        socket.emit('room:error', { message });
      }
    },
  );

  socket.on(
    'room:setSeats',
    (payload: { code?: string; names?: string[] }, ack?: (r: unknown) => void) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        if (!isHostSocket(room, socket.id)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'setSeats',
            code: room.code,
          });
          throw new Error('Only host');
        }
        setSeats(room, payload?.names ?? []);
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
      }
    },
  );

  socket.on(
    'room:addSeat',
    (payload: { code?: string; name?: string }, ack?: (r: unknown) => void) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        if (!isHostSocket(room, socket.id)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'addSeat',
            code: room.code,
          });
          throw new Error('Only host');
        }
        addSeat(room, String(payload?.name ?? ''));
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
      }
    },
  );

  socket.on(
    'room:removeSeat',
    (payload: { code?: string; seatId?: string }, ack?: (r: unknown) => void) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        if (!isHostSocket(room, socket.id)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'removeSeat',
            code: room.code,
          });
          throw new Error('Only host');
        }
        removeSeat(room, String(payload?.seatId ?? ''));
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
      }
    },
  );

  socket.on(
    'room:renameSeat',
    (
      payload: { code?: string; seatId?: string; name?: string },
      ack?: (r: unknown) => void,
    ) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        if (!isHostSocket(room, socket.id)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'renameSeat',
            code: room.code,
          });
          throw new Error('Only host');
        }
        renameSeat(room, String(payload?.seatId ?? ''), String(payload?.name ?? ''));
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
      }
    },
  );

  socket.on(
    'room:reorderSeats',
    (
      payload: { code?: string; orderedIds?: string[] },
      ack?: (r: unknown) => void,
    ) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        if (!isHostSocket(room, socket.id)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'reorderSeats',
            code: room.code,
          });
          throw new Error('Only host');
        }
        reorderSeats(room, payload?.orderedIds ?? []);
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
      }
    },
  );

  socket.on(
    'room:claim',
    (payload: { code?: string; seatIds?: string[] }, ack?: (r: unknown) => void) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        claimSeats(room, socket.id, payload?.seatIds ?? []);
        emitRoom(room.code);
        ack?.({ ok: true, state: publicState(room, socket.id) });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        ack?.({ ok: false, error: message });
        socket.emit('room:error', { message });
      }
    },
  );

  socket.on(
    'room:start',
    (
      payload: {
        code?: string;
        locale?: 'es' | 'en';
        impostorSetup?: ImpostorSetup;
      },
      ack?: (r: unknown) => void,
    ) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        startGame(room, socket.id, {
          locale: payload?.locale,
          impostorSetup: payload?.impostorSetup,
        });
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        if (/only host/i.test(message)) {
          securityLog('warn', 'authz_denied', {
            eventAction: 'start',
            code: String(payload?.code ?? ''),
          });
        }
        ack?.({ ok: false, error: message });
        socket.emit('room:error', { message });
      }
    },
  );

  socket.on(
    'game:action',
    (
      payload: { code?: string; action?: string; data?: Record<string, unknown> },
      ack?: (r: unknown) => void,
    ) => {
      try {
        const room = getRoom(String(payload?.code ?? ''));
        if (!room) throw new Error('Room not found');
        gameAction(room, socket.id, String(payload?.action ?? ''), payload?.data);
        emitRoom(room.code);
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error';
        if (/only host/i.test(message)) {
          securityLog('warn', 'authz_denied', {
            eventAction: String(payload?.action ?? ''),
            code: String(payload?.code ?? ''),
          });
        }
        ack?.({ ok: false, error: message });
        socket.emit('room:error', { message });
      }
    },
  );

  socket.on('disconnect', () => {
    const touched = leaveSocket(socket.id);
    for (const room of touched) {
      emitRoom(room.code);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`API listening on :${PORT}`);
});

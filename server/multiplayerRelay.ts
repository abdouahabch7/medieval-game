import crypto from 'node:crypto';
import type { IncomingMessage, Server as HttpServer } from 'node:http';
import type { Duplex } from 'node:stream';

interface WsClient {
  id: string;
  socket: Duplex;
  buffer: Buffer;
  roomCode: string | null;
  closed: boolean;
}

interface PlayerMeta {
  clientId: string;
  name: string;
  weaponId: string;
  armorId: string;
}

interface RoomState {
  code: string;
  roomName: string;
  isPublic: boolean;
  inDuel: boolean;
  createdAt: number;
  host: PlayerMeta;
  guest: PlayerMeta | null;
}

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  if (len < 126) {
    const out = Buffer.allocUnsafe(2 + len);
    out[0] = 0x81; // FIN + text opcode
    out[1] = len;
    payload.copy(out, 2);
    return out;
  }
  if (len < 65536) {
    const out = Buffer.allocUnsafe(4 + len);
    out[0] = 0x81;
    out[1] = 126;
    out.writeUInt16BE(len, 2);
    payload.copy(out, 4);
    return out;
  }
  const out = Buffer.allocUnsafe(10 + len);
  out[0] = 0x81;
  out[1] = 127;
  out.writeBigUInt64BE(BigInt(len), 2);
  payload.copy(out, 10);
  return out;
}

function encodeWsControlFrame(opcode: number, payload: Buffer = Buffer.alloc(0)): Buffer {
  const len = Math.min(125, payload.length);
  const out = Buffer.allocUnsafe(2 + len);
  out[0] = 0x80 | opcode;
  out[1] = len;
  if (len > 0) payload.copy(out, 2, 0, len);
  return out;
}

function parseWsFrames(
  client: WsClient,
  onMessage: (text: string) => void,
  onClose: () => void,
): void {
  while (client.buffer.length >= 2) {
    const b0 = client.buffer[0];
    const b1 = client.buffer[1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let payloadLen = b1 & 0x7f;
    let offset = 2;

    if (payloadLen === 126) {
      if (client.buffer.length < 4) return;
      payloadLen = client.buffer.readUInt16BE(2);
      offset = 4;
    } else if (payloadLen === 127) {
      if (client.buffer.length < 10) return;
      const bigLen = client.buffer.readBigUInt64BE(2);
      if (bigLen > BigInt(1024 * 1024)) {
        onClose();
        return;
      }
      payloadLen = Number(bigLen);
      offset = 10;
    }

    const maskLen = masked ? 4 : 0;
    const totalLen = offset + maskLen + payloadLen;
    if (client.buffer.length < totalLen) return;

    const payload = Buffer.allocUnsafe(payloadLen);
    if (masked) {
      const mask = client.buffer.subarray(offset, offset + 4);
      const data = client.buffer.subarray(offset + 4, totalLen);
      for (let i = 0; i < payloadLen; i += 1) {
        payload[i] = data[i] ^ mask[i % 4];
      }
    } else {
      client.buffer.copy(payload, 0, offset, totalLen);
    }

    client.buffer = client.buffer.subarray(totalLen);

    if (opcode === 0x8) {
      // Close frame
      if (!client.closed) {
        client.socket.write(encodeWsControlFrame(0x8));
      }
      onClose();
      return;
    }
    if (opcode === 0x9) {
      // Ping -> Pong
      if (!client.closed) {
        client.socket.write(encodeWsControlFrame(0xa, payload));
      }
      continue;
    }
    if (opcode === 0x1) {
      onMessage(payload.toString('utf8'));
    }
  }
}

function generateRoomCode(existing: Set<string>): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 30; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!existing.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

export function attachMultiplayerRelay(httpServer: HttpServer, wsPath = '/ws'): void {
  const clients = new Map<string, WsClient>();
  const rooms = new Map<string, RoomState>();

  const send = (clientId: string, msg: unknown) => {
    const c = clients.get(clientId);
    if (!c || c.closed || c.socket.destroyed) return;
    try {
      c.socket.write(encodeWsTextFrame(JSON.stringify(msg)));
    } catch {
      // Ignore broken pipe
    }
  };

  const getPublicRooms = () =>
    Array.from(rooms.values())
      .filter((r) => r.isPublic)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        code: r.code,
        roomName: r.roomName,
        hostName: r.host.name,
        hostWeaponId: r.host.weaponId,
        hostArmorId: r.host.armorId,
        playerCount: r.guest ? 2 : 1,
        inDuel: r.inDuel,
        createdAt: r.createdAt,
      }));

  const broadcastRoomsList = () => {
    const payload = { type: 'rooms_list', rooms: getPublicRooms() };
    for (const c of clients.values()) {
      if (!c.roomCode) {
        send(c.id, payload);
      }
    }
  };

  const leaveCurrentRoom = (clientId: string) => {
    const client = clients.get(clientId);
    if (!client || !client.roomCode) return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room) return;

    if (room.host.clientId === clientId) {
      // Host left -> notify guest and close room
      if (room.guest) {
        const guestClient = clients.get(room.guest.clientId);
        if (guestClient) guestClient.roomCode = null;
        send(room.guest.clientId, {
          type: 'opponent_left',
          reason: 'Host closed the room.',
        });
      }
      rooms.delete(room.code);
    } else if (room.guest && room.guest.clientId === clientId) {
      room.guest = null;
      room.inDuel = false;
      send(room.host.clientId, {
        type: 'opponent_left',
        reason: 'Challenger left the room.',
      });
      send(room.host.clientId, {
        type: 'room_updated',
        room: {
          code: room.code,
          roomName: room.roomName,
          isPublic: room.isPublic,
          inDuel: room.inDuel,
          role: 'host',
          host: room.host,
          guest: null,
        },
      });
    }
    broadcastRoomsList();
  };

  const handleMessage = (client: WsClient, raw: string) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof msg.type === 'string' ? msg.type : '';

    if (type === 'list_rooms') {
      send(client.id, { type: 'rooms_list', rooms: getPublicRooms() });
      return;
    }

    if (type === 'create_room') {
      leaveCurrentRoom(client.id);
      const code = generateRoomCode(new Set(rooms.keys()));
      const hostName = String(msg.hostName || 'Knight Errant').slice(0, 24).trim() || 'Knight Errant';
      const roomName = String(msg.roomName || `${hostName}'s Lists`).slice(0, 36).trim() || `${hostName}'s Lists`;
      const isPublic = msg.isPublic !== false;
      const weaponId = String(msg.weaponId || 'squire_arming');
      const armorId = String(msg.armorId || 'novice_brigandine');

      const room: RoomState = {
        code,
        roomName,
        isPublic,
        inDuel: false,
        createdAt: Date.now(),
        host: { clientId: client.id, name: hostName, weaponId, armorId },
        guest: null,
      };
      rooms.set(code, room);
      client.roomCode = code;

      send(client.id, {
        type: 'room_joined',
        room: {
          code: room.code,
          roomName: room.roomName,
          isPublic: room.isPublic,
          inDuel: room.inDuel,
          role: 'host',
          host: room.host,
          guest: null,
        },
      });
      broadcastRoomsList();
      return;
    }

    if (type === 'join_room') {
      const code = String(msg.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const room = rooms.get(code);
      if (!room) {
        send(client.id, { type: 'error', message: `No room found with code "${code}".` });
        return;
      }
      if (room.host.clientId === client.id) return;
      if (room.guest) {
        send(client.id, { type: 'error', message: `Room "${code}" is already full (2/2).` });
        return;
      }

      leaveCurrentRoom(client.id);
      const guestName = String(msg.guestName || 'Challenger').slice(0, 24).trim() || 'Challenger';
      const weaponId = String(msg.weaponId || 'squire_arming');
      const armorId = String(msg.armorId || 'novice_brigandine');
      room.guest = { clientId: client.id, name: guestName, weaponId, armorId };
      client.roomCode = room.code;

      send(room.host.clientId, {
        type: 'room_joined',
        room: {
          code: room.code,
          roomName: room.roomName,
          isPublic: room.isPublic,
          inDuel: room.inDuel,
          role: 'host',
          host: room.host,
          guest: room.guest,
        },
      });
      send(room.guest.clientId, {
        type: 'room_joined',
        room: {
          code: room.code,
          roomName: room.roomName,
          isPublic: room.isPublic,
          inDuel: room.inDuel,
          role: 'guest',
          host: room.host,
          guest: room.guest,
        },
      });
      broadcastRoomsList();
      return;
    }

    if (type === 'leave_room') {
      leaveCurrentRoom(client.id);
      return;
    }

    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    if (!room) return;
    const peerId =
      room.host.clientId === client.id
        ? room.guest?.clientId
        : room.guest?.clientId === client.id
          ? room.host.clientId
          : undefined;

    if (type === 'start_duel') {
      if (!room.guest) {
        send(client.id, { type: 'error', message: 'Waiting for an opponent to join.' });
        return;
      }
      room.inDuel = true;
      send(room.host.clientId, { type: 'duel_start' });
      send(room.guest.clientId, { type: 'duel_start' });
      broadcastRoomsList();
      return;
    }

    if (type === 'state' || type === 'hit_event' || type === 'duel_end' || type === 'rematch_request') {
      if (type === 'duel_end') {
        room.inDuel = false;
        broadcastRoomsList();
      }
      if (peerId) {
        send(peerId, msg);
      }
    }
  };

  httpServer.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const reqUrl = (req.url || '').split('?')[0];
    if (reqUrl !== wsPath) return;

    const key = req.headers['sec-websocket-key'];
    if (typeof key !== 'string') {
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash('sha1')
      .update(key + WS_MAGIC)
      .digest('base64');

    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n'),
    );

    const client: WsClient = {
      id: crypto.randomUUID(),
      socket,
      buffer: head.length > 0 ? Buffer.from(head) : Buffer.alloc(0),
      roomCode: null,
      closed: false,
    };
    clients.set(client.id, client);

    const cleanup = () => {
      if (client.closed) return;
      client.closed = true;
      leaveCurrentRoom(client.id);
      clients.delete(client.id);
      if (!socket.destroyed) socket.destroy();
    };

    socket.on('data', (chunk: Buffer) => {
      client.buffer = Buffer.concat([client.buffer, chunk]);
      parseWsFrames(
        client,
        (text) => handleMessage(client, text),
        cleanup,
      );
    });
    socket.on('close', cleanup);
    socket.on('error', cleanup);

    // Send initial rooms list immediately on connect
    send(client.id, { type: 'rooms_list', rooms: getPublicRooms() });
  });
}

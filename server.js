/**
 * OLHA BOMBA, DESGRAÇA! - Servidor Multiplayer v3.0 (Node.js + Express + Socket.IO)
 * ----------------------------------------------------------------------------------
 * - Serve o jogo (olha_bomba_desgraca.html) e o PWA (/manifest.json)
 * - Serve a pasta /personagens com os sprites oficiais
 * - Gerencia salas de até 4 jogadores com Host Migration automática
 */

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  pingInterval: 10000,
  pingTimeout: 8000
});

const PORT = process.env.PORT || 3000;
const RANKING_FILE = path.join(__dirname, 'ranking.json');

const rooms = new Map();

let rankingMap = {};
try {
  if (fs.existsSync(RANKING_FILE)) {
    rankingMap = JSON.parse(fs.readFileSync(RANKING_FILE, 'utf8')) || {};
  }
} catch (e) {
  rankingMap = {};
}

function saveRanking() {
  try {
    fs.writeFileSync(RANKING_FILE, JSON.stringify(rankingMap, null, 2), 'utf8');
  } catch (e) {}
}

function getTopRanking() {
  return Object.entries(rankingMap)
    .map(([name, wins]) => ({ name, wins }))
    .sort((a, b) => b.wins - a.wins)
    .slice(0, 10);
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms.has(code));
  return code;
}

function buildLobbySlots(room) {
  return room.slots.map((entry, idx) => {
    if (entry) {
      const charIdx = entry.custom && typeof entry.custom.charIdx === 'number'
        ? entry.custom.charIdx
        : (entry.custom && typeof entry.custom.colorIdx === 'number' ? entry.custom.colorIdx : idx);
      const head = (entry.custom && entry.custom.head) || 'none';
      return {
        slot: idx,
        clientId: entry.clientId,
        name: entry.name || (idx === 0 ? 'P1 (Host)' : `P${idx + 1} (Amigo)`),
        charIdx,
        colorIdx: charIdx,
        head,
        isHuman: true
      };
    }
    return {
      slot: idx,
      clientId: null,
      name: `Vaga ${idx + 1} (Bot)`,
      charIdx: idx,
      colorIdx: idx,
      head: 'none',
      isHuman: false
    };
  });
}

// ==================== ROTAS HTTP & PWA ====================
app.use('/personagens', express.static(path.join(__dirname, 'personagens')));
app.use('/arenas_semi3d', express.static(path.join(__dirname, 'arenas_semi3d')));

app.get('/manifest.json', (req, res) => {
  const manifestPath = path.join(__dirname, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    res.sendFile(manifestPath);
  } else {
    res.json({
      name: 'Olha Bomba, Desgraça!',
      short_name: 'Olha Bomba!',
      start_url: '/',
      display: 'standalone',
      background_color: '#1e1142',
      theme_color: '#3b1d6e'
    });
  }
});

app.get('/', (req, res) => {
  const gamePath = path.join(__dirname, 'olha_bomba_desgraca.html');
  const indexPath = path.join(__dirname, 'index.html');
  if (fs.existsSync(gamePath)) {
    res.sendFile(gamePath);
  } else if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Coloque o arquivo olha_bomba_desgraca.html na mesma pasta do server.js!');
  }
});

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    game: 'Olha Bomba, Desgraça! v3.0 Hero-Bomber',
    activeRooms: rooms.size,
    uptimeSeconds: Math.floor(process.uptime())
  });
});

// ==================== EVENTOS SOCKET.IO ====================
io.on('connection', (socket) => {
  console.log(`[+] Conectado: ${socket.id}`);

  socket.on('create_room', (payload, ack) => {
    try {
      const data = payload || {};
      const code = generateRoomCode();
      const hostEntry = {
        slot: 0,
        socketId: socket.id,
        clientId: data.clientId || socket.id,
        name: (data.nickname || '').trim().substring(0, 12) || 'P1 (Host)',
        custom: data.custom || { charIdx: 0, faceIdx: 1, head: 'cap', faceAcc: 'none', arms: 'watch', feet: 'sneakers' }
      };

      const room = {
        code,
        hostSocketId: socket.id,
        inGame: false,
        isPublic: data.isPublic !== false,
        config: data.config || { arena: 'picnic', mode: 'arcade', difficulty: 'normal' },
        slots: [hostEntry, null, null, null]
      };

      rooms.set(code, room);
      socket.join(code);
      socket.data.roomCode = code;
      socket.data.slot = 0;

      console.log(`[SALA ${code}] Criada por ${hostEntry.name} (${socket.id})`);

      if (typeof ack === 'function') {
        ack({ ok: true, code, slot: 0, slots: buildLobbySlots(room) });
      }
    } catch (err) {
      console.error('Erro em create_room:', err);
      if (typeof ack === 'function') ack({ ok: false, error: 'Erro interno ao criar sala.' });
    }
  });

  socket.on('join_room', (payload, ack) => {
    try {
      const data = payload || {};
      const code = String(data.code || '').trim().toUpperCase();
      const room = rooms.get(code);

      if (!room) {
        if (typeof ack === 'function') ack({ ok: false, error: `Sala ${code} não encontrada.` });
        return;
      }

      const freeSlot = room.slots.findIndex((s, i) => i >= 1 && s === null);
      if (freeSlot === -1) {
        if (typeof ack === 'function') ack({ ok: false, error: `A sala ${code} já está cheia (4/4)!` });
        return;
      }

      const clientEntry = {
        slot: freeSlot,
        socketId: socket.id,
        clientId: data.clientId || socket.id,
        name: (data.nickname || '').trim().substring(0, 12) || `P${freeSlot + 1} (Amigo)`,
        custom: data.custom || { charIdx: freeSlot, faceIdx: 0, head: 'none', faceAcc: 'none', arms: 'none', feet: 'none' }
      };

      room.slots[freeSlot] = clientEntry;
      socket.join(code);
      socket.data.roomCode = code;
      socket.data.slot = freeSlot;

      const slotsSummary = buildLobbySlots(room);
      console.log(`[SALA ${code}] ${clientEntry.name} entrou no slot P${freeSlot + 1}`);

      io.to(room.hostSocketId).emit('player_joined', {
        slot: freeSlot,
        clientId: clientEntry.clientId,
        nickname: clientEntry.name,
        custom: clientEntry.custom
      });

      io.to(code).emit('lobby_update', {
        slots: slotsSummary,
        config: room.config
      });

      if (typeof ack === 'function') {
        ack({
          ok: true,
          code,
          slot: freeSlot,
          slots: slotsSummary,
          inGame: room.inGame,
          config: room.config
        });
      }
    } catch (err) {
      console.error('Erro em join_room:', err);
      if (typeof ack === 'function') ack({ ok: false, error: 'Erro interno ao entrar na sala.' });
    }
  });

  socket.on('update_custom', (payload) => {
    const code = socket.data.roomCode;
    const slot = socket.data.slot;
    const room = rooms.get(code);
    if (!room || typeof slot !== 'number' || !room.slots[slot]) return;

    const data = payload || {};
    if (data.custom) room.slots[slot].custom = data.custom;
    if (data.nickname) room.slots[slot].name = String(data.nickname).trim().substring(0, 12) || room.slots[slot].name;

    if (slot >= 1) {
      io.to(room.hostSocketId).emit('player_custom_updated', {
        slot,
        nickname: room.slots[slot].name,
        custom: room.slots[slot].custom
      });
    }

    io.to(code).emit('lobby_update', {
      slots: buildLobbySlots(room),
      config: room.config
    });
  });

  socket.on('start_game', (payload) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostSocketId !== socket.id) return;

    room.inGame = true;
    if (payload && payload.config) room.config = payload.config;

    console.log(`[SALA ${code}] Partida iniciada!`);
    io.to(code).emit('game_start', {
      slots: buildLobbySlots(room),
      config: room.config
    });
  });

  socket.on('game_state', (state) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostSocketId !== socket.id || !state) return;

    const isCritical = !!(
      state.g ||
      state.gameState !== 'playing' ||
      (state.sfx && state.sfx.length > 0) ||
      (state.kf && state.kf.length > 0) ||
      (state.cb && state.cb.length > 0)
    );
    if (isCritical) {
      socket.to(code).emit('game_state', state);
    } else {
      socket.to(code).volatile.emit('game_state', state);
    }
  });

  socket.on('player_input', (data) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !data) return;

    io.to(room.hostSocketId).emit('player_input', {
      slot: socket.data.slot,
      clientId: data.clientId,
      keys: data.keys,
      bomb: !!data.bomb,
      power: !!data.power
    });
  });

  socket.on('ping_req', (timestamp) => {
    socket.emit('ping_res', timestamp);
  });

  socket.on('list_rooms', (ack) => {
    const publicList = [];
    for (const room of rooms.values()) {
      if (!room.isPublic || room.inGame) continue;
      const count = room.slots.filter(Boolean).length;
      if (count >= 4) continue;
      publicList.push({
        code: room.code,
        hostName: room.slots[0] ? room.slots[0].name : 'Host',
        count,
        mode: room.config ? room.config.mode : 'arcade',
        arena: room.config ? room.config.arena : 'picnic'
      });
    }
    if (typeof ack === 'function') ack({ ok: true, rooms: publicList });
  });

  socket.on('send_emote', (payload) => {
    const code = socket.data.roomCode;
    if (!code || !payload || !payload.text) return;
    io.to(code).emit('emote', {
      slot: socket.data.slot,
      text: String(payload.text).substring(0, 28)
    });
  });

  socket.on('report_win', (payload) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostSocketId !== socket.id) return;
    const winnerName = String((payload && payload.name) || '').trim().substring(0, 16);
    if (!winnerName || winnerName.endsWith('🤖')) return;
    rankingMap[winnerName] = (rankingMap[winnerName] || 0) + 1;
    saveRanking();
  });

  socket.on('get_ranking', (ack) => {
    if (typeof ack === 'function') ack({ ok: true, ranking: getTopRanking() });
  });

  function handleLeave() {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    socket.leave(code);
    socket.data.roomCode = null;
    socket.data.slot = null;

    if (!room) return;

    if (room.hostSocketId === socket.id) {
      // Host Migration: procura o próximo jogador conectado na sala para assumir o comando!
      const nextIdx = room.slots.findIndex((s, i) => i >= 1 && s !== null);
      if (nextIdx !== -1) {
        const promoted = room.slots[nextIdx];
        room.slots[0] = { ...promoted, slot: 0 };
        room.slots[nextIdx] = null;
        room.hostSocketId = promoted.socketId;

        const nextSocket = io.sockets.sockets.get(promoted.socketId);
        if (nextSocket) nextSocket.data.slot = 0;

        console.log(`[SALA ${code}] Host Migration -> ${promoted.name} agora é o novo Host!`);
        io.to(code).emit('host_migrated', { newHostSocketId: promoted.socketId });
        io.to(code).emit('lobby_update', {
          slots: buildLobbySlots(room),
          config: room.config
        });
      } else {
        console.log(`[SALA ${code}] Host saiu e não havia outros jogadores. Sala encerrada.`);
        rooms.delete(code);
      }
    } else {
      const idx = room.slots.findIndex((s) => s && s.socketId === socket.id);
      if (idx >= 1) {
        const leftName = room.slots[idx].name;
        room.slots[idx] = null;
        console.log(`[SALA ${code}] ${leftName} saiu do slot P${idx + 1}`);
        io.to(room.hostSocketId).emit('player_left', { slot: idx });
        io.to(code).emit('lobby_update', {
          slots: buildLobbySlots(room),
          config: room.config
        });
      }
    }
  }

  socket.on('leave_room', handleLeave);
  socket.on('disconnect', () => {
    console.log(`[-] Desconectado: ${socket.id}`);
    handleLeave();
  });
});

server.listen(PORT, () => {
  console.log('====================================================');
  console.log(`💣 OLHA BOMBA, DESGRAÇA! v3.0 - Servidor rodando!`);
  console.log(`🌐 Acesse: http://localhost:${PORT}`);
  console.log('====================================================');
});
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// --- ИНИЦИАЛИЗАЦИЯ SQLITE ---
// Файл database.sqlite создастся сам.
// ВАЖНО: На Render Free этот файл удалится при перезагрузке!
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Ошибка БД:', err.message);
    else console.log('Подключено к SQLite.');
});

// Создаем таблицы, если их нет
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        avatar TEXT
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS chats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        isGroup INTEGER, -- 0 или 1
        lastMessage TEXT,
        updatedAt INTEGER
    )`);

    // Таблица связи многие-ко-многим для участников чата
    db.run(`CREATE TABLE IF NOT EXISTS chat_members (
        chat_id INTEGER,
        user_id INTEGER
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chatId INTEGER,
        senderId INTEGER,
        content TEXT,
        timestamp INTEGER
    )`);
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" }
});

// --- ЛОГИКА RATE LIMIT (Анти-спам) ---
const userRateLimit = new Map();

const checkRateLimit = (socketId) => {
  const now = Date.now();
  if (!userRateLimit.has(socketId)) {
    userRateLimit.set(socketId, { lastMsgTime: now, fastMsgCount: 0, slowModeUntil: 0 });
    return true;
  }
  const userData = userRateLimit.get(socketId);

  if (userData.slowModeUntil > now) {
    if (now - userData.lastMsgTime < 3000) return false; 
  } else {
    if (userData.slowModeUntil > 0 && userData.slowModeUntil <= now) {
        userData.slowModeUntil = 0;
        userData.fastMsgCount = 0;
    }
    const timePassed = now - userData.lastMsgTime;
    if (timePassed < 1000) {
      userData.fastMsgCount++;
      if (userData.fastMsgCount > 5) {
        userData.slowModeUntil = now + 10000;
        console.log(`Socket ${socketId} -> Slow Mode`);
      }
      return false;
    } else {
      if(userData.fastMsgCount > 0) userData.fastMsgCount--;
    }
  }
  userData.lastMsgTime = now;
  return true;
};

// --- SOCKET IO ---
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_chat', (userId) => {
    socket.join(userId.toString());
  });

  socket.on('join_room', (chatId) => {
    socket.join(chatId.toString());
  });

  socket.on('send_message', (data) => {
    if (!checkRateLimit(socket.id)) {
      socket.emit('error_limit', 'Слишком быстро! Подождите.');
      return;
    }

    const { chatId, senderId, content } = data;
    const timestamp = Date.now();

    // Сохраняем сообщение
    db.run(`INSERT INTO messages (chatId, senderId, content, timestamp) VALUES (?, ?, ?, ?)`, 
      [chatId, senderId, content, timestamp], 
      function(err) {
        if (err) return console.error(err);
        
        // Обновляем чат
        db.run(`UPDATE chats SET lastMessage = ?, updatedAt = ? WHERE id = ?`, [content, timestamp, chatId]);

        // Получаем данные отправителя, чтобы отправить их на фронт сразу
        db.get(`SELECT id as _id, username, avatar FROM users WHERE id = ?`, [senderId], (err, userRow) => {
            const msgPayload = {
                chatId,
                sender: userRow,
                content,
                timestamp
            };
            io.to(chatId.toString()).emit('receive_message', msgPayload);
        });
    });
  });
});

// --- REST API (SQLite) ---

// Вспомогательная функция для промисов (SQLite callback-based)
const dbGet = (query, params) => new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => err ? reject(err) : resolve(row));
});
const dbAll = (query, params) => new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => err ? reject(err) : resolve(rows));
});
const dbRun = (query, params) => new Promise((resolve, reject) => {
    db.run(query, params, function(err) { err ? reject(err) : resolve(this); });
});

// Логин
app.post('/api/login', async (req, res) => {
    const { username } = req.body;
    try {
        let user = await dbGet(`SELECT id as _id, username, avatar FROM users WHERE username = ?`, [username]);
        if (!user) {
            const result = await dbRun(`INSERT INTO users (username, avatar) VALUES (?, ?)`, [username, '']);
            user = { _id: result.lastID, username, avatar: '' };
        }
        res.json(user);
    } catch(e) { res.status(500).json({error: e.message}); }
});

// Поиск
app.get('/api/users/search', async (req, res) => {
    const { query } = req.query;
    try {
        const users = await dbAll(`SELECT id as _id, username, avatar FROM users WHERE username LIKE ? LIMIT 10`, [`%${query}%`]);
        res.json(users);
    } catch(e) { res.status(500).json({error: e.message}); }
});

// Обновление профиля
app.put('/api/users/:id', async (req, res) => {
    const { username, avatar } = req.body;
    await dbRun(`UPDATE users SET username = ?, avatar = ? WHERE id = ?`, [username, avatar, req.params.id]);
    res.json({ success: true });
});

// Создание чата
app.post('/api/chats', async (req, res) => {
    const { myId, partnerId, isGroup, groupName } = req.body;
    
    // Для простоты кода здесь только создание приватных чатов, 
    // так как SQL логика Many-to-Many для групп сложнее в одной функции
    
    // 1. Проверяем есть ли чат
    const existingChats = await dbAll(`
        SELECT c.id as _id, c.name, c.isGroup, c.lastMessage 
        FROM chats c
        JOIN chat_members m1 ON c.id = m1.chat_id
        JOIN chat_members m2 ON c.id = m2.chat_id
        WHERE c.isGroup = 0 AND m1.user_id = ? AND m2.user_id = ?
    `, [myId, partnerId]);

    if (existingChats.length > 0) {
        // Нужно подтянуть участников для формата фронтенда
        const chat = existingChats[0];
        const members = await dbAll(`SELECT u.id as _id, u.username, u.avatar FROM users u JOIN chat_members cm ON u.id = cm.user_id WHERE cm.chat_id = ?`, [chat._id]);
        chat.members = members;
        return res.json(chat);
    }

    // 2. Создаем новый
    const result = await dbRun(`INSERT INTO chats (name, isGroup, updatedAt) VALUES (?, 0, ?)`, ['Private', Date.now()]);
    const newChatId = result.lastID;
    
    await dbRun(`INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)`, [newChatId, myId]);
    await dbRun(`INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)`, [newChatId, partnerId]);

    const newChat = { _id: newChatId, name: 'Private', isGroup: false, lastMessage: null };
    const members = await dbAll(`SELECT id as _id, username, avatar FROM users WHERE id IN (?, ?)`, [myId, partnerId]);
    newChat.members = members;
    
    res.json(newChat);
});

// Получить мои чаты
app.get('/api/chats/:userId', async (req, res) => {
    // Получаем ID чатов где есть юзер
    const chatIdsRaw = await dbAll(`SELECT chat_id FROM chat_members WHERE user_id = ?`, [req.params.userId]);
    const chatIds = chatIdsRaw.map(r => r.chat_id);
    
    if (chatIds.length === 0) return res.json([]);

    // Получаем сами чаты
    const chats = await dbAll(`SELECT id as _id, name, isGroup, lastMessage, updatedAt FROM chats WHERE id IN (${chatIds.join(',')}) ORDER BY updatedAt DESC`);

    // Для каждого чата нужно получить участников (N+1 проблема, но для пет проекта пойдет)
    for (let chat of chats) {
        chat.isGroup = !!chat.isGroup; // 1/0 -> true/false
        chat.members = await dbAll(`
            SELECT u.id as _id, u.username, u.avatar 
            FROM users u 
            JOIN chat_members cm ON u.id = cm.user_id 
            WHERE cm.chat_id = ?
        `, [chat._id]);
    }

    res.json(chats);
});

// История сообщений
app.get('/api/messages/:chatId', async (req, res) => {
    const msgs = await dbAll(`
        SELECT m.content, m.timestamp, u.id as sender_id, u.username as sender_name, u.avatar as sender_avatar 
        FROM messages m
        JOIN users u ON m.senderId = u.id
        WHERE m.chatId = ?
        ORDER BY m.timestamp ASC
    `, [req.params.chatId]);

    // Форматируем под ожидание фронтенда
    const formatted = msgs.map(m => ({
        content: m.content,
        timestamp: m.timestamp,
        sender: {
            _id: m.sender_id,
            username: m.sender_name,
            avatar: m.sender_avatar
        }
    }));

    res.json(formatted);
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running with SQLite on port ${PORT}`);
});
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, 'notes.json');

app.use(cors());
app.use(express.json());

function readNotes() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]');
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveNotes(notes) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(notes, null, 2));
}

function notifyClients() {
  io.emit('notesUpdated', readNotes());
}

app.get('/', (req, res) => {
  res.json({ message: 'NoteNest API is running!' });
});

app.get('/notes', (req, res) => {
  res.json(readNotes());
});

app.post('/notes', (req, res) => {
  const {
    title,
    content = '',
    tags = [],
    colour = '#fff2b3',
    pinned = false
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const notes = readNotes();

  const note = {
    id: crypto.randomUUID(),
    title: title.trim(),
    content,
    tags,
    colour,
    pinned,
    createdAt: new Date().toISOString()
  };

  notes.push(note);
  saveNotes(notes);
  notifyClients();

  res.status(201).json(note);
});

app.put('/notes/:id', (req, res) => {
  const notes = readNotes();
  const index = notes.findIndex(n => n.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Note not found' });
  }

  const { title, content, tags, colour, pinned } = req.body;

  if (title !== undefined && !String(title).trim()) {
    return res.status(400).json({ error: 'Title cannot be empty' });
  }

  notes[index] = {
    ...notes[index],
    ...(title !== undefined && { title: String(title).trim() }),
    ...(content !== undefined && { content }),
    ...(tags !== undefined && { tags }),
    ...(colour !== undefined && { colour }),
    ...(pinned !== undefined && { pinned })
  };

  saveNotes(notes);
  notifyClients();

  res.json(notes[index]);
});

app.delete('/notes/:id', (req, res) => {
  const notes = readNotes();
  const updated = notes.filter(n => n.id !== req.params.id);

  if (updated.length === notes.length) {
    return res.status(404).json({ error: 'Note not found' });
  }

  saveNotes(updated);
  notifyClients();

  res.json({ message: 'Note deleted successfully' });
});

io.on('connection', socket => {
  console.log('A client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('A client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`NoteNest API running at http://localhost:${PORT}`);
});
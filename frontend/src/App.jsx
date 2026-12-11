import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { jsPDF } from 'jspdf';
import ReactMarkdown from 'react-markdown';
import './App.css';

const API = 'https://notenest-pg34.onrender.com';
function downloadMarkdown(notes) {
  const markdown = notes.map(note =>
    `# ${note.title}\n\n${note.content}\n`
  ).join('\n---\n\n');

  const blob = new Blob([markdown], {
    type: 'text/markdown'
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'NoteNest-Notes.md';
  link.click();
  URL.revokeObjectURL(url);
}

function downloadPDF(notes) {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text('NoteNest Notes', 14, y);
  y += 15;

  notes.forEach(note => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(14);
    doc.text(note.title || 'Untitled', 14, y);
    y += 8;

    doc.setFontSize(11);
    const lines = doc.splitTextToSize(note.content || '', 180);

    lines.forEach(line => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 14, y);
      y += 6;
    });

    y += 10;
  });

  doc.save('NoteNest-Notes.pdf');
}
function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const [tagInput, setTagInput] = useState('Personal');
  const [colour, setColour] = useState('#fff2b3');
  const [selectedTag, setSelectedTag] = useState('All');
  const [showForm, setShowForm] = useState(false);
const [editingNoteId, setEditingNoteId] = useState(null);

  useEffect(() => {
    fetch(`${API}/notes`)
      .then(res => {
        if (!res.ok) throw new Error('Could not load notes');
        return res.json();
      })
      .then(data => setNotes(data))
      .catch(() => setError('Cannot connect to backend.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const socket = io(API);

    socket.on('notesUpdated', updatedNotes => {
      setNotes(updatedNotes);
    });

    return () => socket.disconnect();
  }, []);

  async function addNote(e) {
  e.preventDefault();
  if (!title.trim()) return;

  try {
    const isEditing = editingNoteId !== null;

    const res = await fetch(
      isEditing
        ? `${API}/notes/${editingNoteId}`
        : `${API}/notes`,
      {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
  title,
  content,
  tags: tagInput.split(',').map(tag => tag.trim()).filter(Boolean),
  colour
})
      }
    );

    if (!res.ok) throw new Error('Could not save note');

    const savedNote = await res.json();

    setNotes(old =>
      isEditing
        ? old.map(n => n.id === savedNote.id ? savedNote : n)
        : old.some(n => n.id === savedNote.id) ? old : [...old, savedNote]
    );

    setTitle('');
    setContent('');
    setTagInput('Personal');
    setPreview(false);
    setShowForm(false);
    setEditingNoteId(null);
    setError('');
  } catch (err) {
    setError(err.message);
  }
}

  function editNote(note) {
  setEditingNoteId(note.id);
  setTitle(note.title);
  setContent(note.content || '');
  setTagInput((note.tags || []).join(', '));
  setColour(note.colour || '#fff2b3');
  setPreview(false);
  setShowForm(true);
}

  async function deleteNote(id) {
    try {
      const res = await fetch(`${API}/notes/${id}`, {
        method: 'DELETE'
      });

      if (!res.ok) throw new Error('Could not delete note');

      setNotes(old => old.filter(n => n.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function togglePin(note) {
    try {
      const res = await fetch(`${API}/notes/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !note.pinned })
      });

      if (!res.ok) throw new Error('Could not pin note');

      const updated = await res.json();
      setNotes(old =>
        old.map(n => n.id === updated.id ? updated : n)
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const allTags = ['All', ...new Set(notes.flatMap(note => note.tags || []))];
  const filtered = notes
  .filter(n =>
    (n.title + ' ' + n.content)
      .toLowerCase()
      .includes(search.toLowerCase())
  )
  .filter(n =>
    selectedTag === 'All' || (n.tags || []).includes(selectedTag)
  )
  .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  return (
    <main className="app">
      <header>
        <h1>🌿 NoteNest</h1>
        <p>Your thoughts, beautifully organised.</p>
      </header>

      {error && <p role="alert" className="error">{error}</p>}

     <button
  type="button"
  onClick={() => {
    setEditingNoteId(null);
    setTitle('');
    setContent('');
    setTagInput('Personal');
    setColour('#fff2b3');
    setShowForm(true);
  }}
>
  + New Note
</button>
      {showForm && (
  <section className="composer">
        <h2>Create a new note</h2>
        <button
  type="button"
  onClick={() => {
    setShowForm(false);
    setEditingNoteId(null);
  }}
>
  ✖ Close
</button>
        <input
  value={tagInput}
  onChange={e => setTagInput(e.target.value)}
  placeholder="Enter tags (comma separated)"
/>

        <form onSubmit={addNote}>
          <label>
  Choose note colour:
  <input
    type="color"
    value={colour}
    onChange={e => setColour(e.target.value)}
  />
</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Note title..."
            required
          />

          <div className="preview-buttons">
            <button
              type="button"
              onClick={() => setPreview(false)}
              disabled={!preview}
            >
              Edit
            </button>

            <button
              type="button"
              onClick={() => setPreview(true)}
              disabled={preview}
            >
              Preview
            </button>
          </div>

          {preview ? (
            <div className="markdown-preview">
              <ReactMarkdown>{content || '*Nothing to preview yet.*'}</ReactMarkdown>
            </div>
          ) : (
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Write your thoughts using Markdown..."
            />
          )}

          <button type="submit">+ Add Note</button>
        </form>
      </section>
      )}

      <button
  type="button"
  onClick={() => downloadMarkdown(notes)}
>
  Download All Notes (.md)
</button>
     <button
  type="button"
  onClick={() => downloadPDF(notes)}
>
  Download Notes as PDF
</button> 
      <input
        className="search"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍 Search your notes..."
      />

      <div className="tag-filters">
  {allTags.map(tag => (
    <button
      key={tag}
      type="button"
      className={selectedTag === tag ? 'active-tag' : ''}
      onClick={() => setSelectedTag(tag)}
    >
      {tag}
    </button>
  ))}
</div>
      <section className="notes">
        {loading ? <p>Loading notes...</p> :
          filtered.map(note => (
            <article
              className="note"
              key={note.id}
              style={{ background: note.colour }}
            >
              <h3>{note.title}</h3>

              <ReactMarkdown>
                {note.content || ''}
              </ReactMarkdown>

              <small>
                {note.createdAt?.slice(0, 10)} · {(note.tags || []).join(', ')}
              </small>

              <div className="actions">
                <button onClick={() => togglePin(note)}>
                  {note.pinned ? '📌 Unpin' : '📍 Pin'}
                </button>
                <button onClick={() => editNote(note)}>✏️ Edit</button>
                <button onClick={() => deleteNote(note.id)}>🗑 Delete</button>
              </div>
            </article>
          ))
        }

        {!loading && filtered.length === 0 &&
          <p>No notes yet. Create your first note!</p>
        }
      </section>
    </main>
  );
}

export default App;
import { useState, useEffect } from 'react'
import { apiFetch } from '../../lib/api'

export function NotesList({ onBack }) {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function loadNotes() {
    try {
      const res = await apiFetch('/notes')
      if (!res.ok) throw new Error('Failed to load')
      setNotes(await res.json())
    } catch (e) {
      if (e.message === 'UNAUTHORIZED') {
        window.location.reload()
      } else {
        setError('Failed to load notes')
      }
    }
  }

  useEffect(() => {
    loadNotes()
  }, [])

  async function addNote(e) {
    e.preventDefault()
    if (!title.trim()) return
    
    setIsLoading(true)
    setError('')
    
    try {
      const res = await apiFetch('/notes', {
        method: 'POST',
        body: JSON.stringify({ title, content }),
      })
      if (!res.ok) throw new Error()
      setTitle('')
      setContent('')
      await loadNotes()
    } catch (e) {
      setError('Failed to add note')
    } finally {
      setIsLoading(false)
    }
  }

  async function deleteNote(id) {
    try {
      await apiFetch(`/notes/${id}`, { method: 'DELETE' })
      await loadNotes()
    } catch (e) {
      setError('Failed to delete note')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={onBack}
            className="text-olive-600 hover:text-olive-700 font-medium mb-2 inline-flex items-center gap-2"
          >
            ← Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">My Notes</h1>
        </div>
      </div>

      <div className="card">
        <form onSubmit={addNote} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Enter note title"
              required
            />
          </div>

          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
              Content
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input-field"
              placeholder="Enter note content"
              rows={4}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary disabled:opacity-50"
          >
            {isLoading ? 'Adding...' : 'Add Note'}
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {notes.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500">No notes yet. Create your first note above!</p>
          </div>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="card">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{note.title}</h3>
                  <p className="text-gray-600 whitespace-pre-wrap">{note.content}</p>
                </div>
                <button
                  onClick={() => deleteNote(note.id)}
                  className="btn-danger flex-shrink-0"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
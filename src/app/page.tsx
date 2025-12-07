'use client';

import { useState } from 'react';
import { useOscar } from '@/lib/context';
import Link from 'next/link';

export default function HomePage() {
  const { oscars, loading, createOscar, deleteOscar } = useOscar();
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', year: new Date().getFullYear() });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createOscar({
      title: formData.title,
      year: formData.year,
      categories: [],
    });
    setFormData({ title: '', year: new Date().getFullYear() });
    setShowModal(false);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this Oscar ceremony?')) {
      await deleteOscar(id);
    }
  };

  const getUniqueFilmCount = (oscar: typeof oscars[0]) => {
    const filmIds = new Set<string>();
    for (const cat of oscar.categories) {
      for (const nom of cat.nominations) {
        filmIds.add(nom.filmId);
      }
    }
    return filmIds.size;
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <header className="flex justify-between items-center mb-lg">
          <div>
            <h1 className="text-gold">Awards Tracker</h1>
            <p className="text-muted mt-sm">Track nominations and predictions mit meinem Schnatz</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Oscar Ceremony
          </button>
        </header>

        {/* Oscar Grid */}
        {oscars.length === 0 ? (
          <div className="empty-state">
            <h3>No Oscar ceremonies yet</h3>
            <p>Create your first Oscar ceremony to start tracking nominations!</p>
            <button className="btn btn-primary mt-lg" onClick={() => setShowModal(true)}>
              + Create Oscar Ceremony
            </button>
          </div>
        ) : (
          <div className="grid grid-3">
            {oscars
              .sort((a, b) => b.year - a.year)
              .map((oscar) => (
                <Link href={`/oscars/${oscar.id}`} key={oscar.id}>
                  <div className="card card-clickable">
                    <div className="flex justify-between items-center mb-md">
                      <span className="badge badge-gold">{oscar.year}</span>
                      <button
                        className="btn btn-ghost btn-sm hover:text-red-400"
                        onClick={(e) => handleDelete(oscar.id, e)}
                        title="Delete"
                      >
                        DELETE
                      </button>
                    </div>
                    <h3>{oscar.title}</h3>
                    <div className="flex gap-md mt-md text-muted">
                      <span>{getUniqueFilmCount(oscar)} films</span>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        )}

        {/* Create Oscar Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Create Oscar Ceremony</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., 97th Academy Awards"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="2025"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="flex gap-md mt-lg">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Ceremony
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

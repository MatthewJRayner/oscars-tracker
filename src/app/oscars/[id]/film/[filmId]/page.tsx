'use client';

import { useState, useEffect, use } from 'react';
import { useOscar } from '@/lib/context';
import Link from 'next/link';
import { Oscar, Film, Category, Nomination } from '@/types';

export default function FilmPage({ params }: { params: Promise<{ id: string; filmId: string }> }) {
    const { id, filmId } = use(params);
    const { getOscar, getFilm, updateFilm, updateNomination, addNomination, refresh, loading } = useOscar();
    const [oscar, setOscar] = useState<Oscar | null>(null);
    const [film, setFilm] = useState<Film | null>(null);
    const [nominations, setNominations] = useState<{ category: Category; nomination: Nomination }[]>([]);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [newNomination, setNewNomination] = useState({ categoryId: '', nominees: '' });
    const [editFormData, setEditFormData] = useState({ title: '', year: 0, director: '', poster: '' });

    useEffect(() => {
        loadData();
    }, [id, filmId, loading]);

    const loadData = async () => {
        const oscarData = await getOscar(id);
        const filmData = await getFilm(filmId);

        if (oscarData && filmData) {
            setOscar(oscarData);
            setFilm(filmData);

            // Get all nominations for this film
            const noms: { category: Category; nomination: Nomination }[] = [];
            for (const category of oscarData.categories) {
                for (const nomination of category.nominations) {
                    if (nomination.filmId === filmId) {
                        noms.push({ category, nomination });
                    }
                }
            }
            setNominations(noms);
        }
    };

    const toggleSeen = async () => {
        if (!film) return;
        await updateFilm(filmId, { seen: !film.seen });
        await refresh();
        await loadData();
    };

    const toggleNomination = async (categoryId: string, nominationId: string, field: 'm_think' | 'm_want' | 't_think' | 't_want') => {
        const nom = nominations.find(n => n.nomination.id === nominationId);
        if (!nom) return;

        await updateNomination(id, categoryId, nominationId, {
            [field]: !nom.nomination[field]
        });
        await refresh();
        await loadData();
    };

    // Get categories that this film is NOT already nominated in
    const getAvailableCategories = () => {
        if (!oscar) return [];
        const nominatedCategoryIds = new Set(nominations.map(n => n.category.id));
        return oscar.categories.filter(cat => !nominatedCategoryIds.has(cat.id));
    };

    const handleAddNomination = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newNomination.categoryId) return;

        await addNomination(id, newNomination.categoryId, {
            filmId: filmId,
            nominees: newNomination.nominees.split(',').map(n => n.trim()).filter(n => n),
            m_think: false,
            m_want: false,
            t_think: false,
            t_want: false,
            isWinner: false,
        });

        setNewNomination({ categoryId: '', nominees: '' });
        setShowAddModal(false);
        await refresh();
        await loadData();
    };

    const openEditModal = () => {
        if (!film) return;
        setEditFormData({
            title: film.title,
            year: film.year,
            director: film.director,
            poster: film.poster || ''
        });
        setShowEditModal(true);
    };

    const handleEditFilm = async (e: React.FormEvent) => {
        e.preventDefault();
        await updateFilm(filmId, {
            title: editFormData.title,
            year: editFormData.year,
            director: editFormData.director,
            poster: editFormData.poster || undefined
        });
        setShowEditModal(false);
        await refresh();
        await loadData();
    };

    if (loading || !oscar || !film) {
        return (
            <div className="page">
                <div className="container loading">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    const winCount = nominations.filter(n => n.nomination.isWinner).length;
    const availableCategories = getAvailableCategories();

    return (
        <div className="page">
            <div className="container">
                {/* Header */}
                <header className="mb-lg">
                    <Link href={`/oscars/${id}`} className="text-muted mb-md" style={{ display: 'inline-block' }}>
                        ← Back to {oscar.title}
                    </Link>
                </header>

                {/* Film Details */}
                <div className="card mb-lg">
                    <div className="flex gap-lg">
                        {/* Poster - clickable to edit */}
                        <div
                            onClick={openEditModal}
                            style={{
                                width: '150px',
                                minWidth: '150px',
                                height: '225px',
                                background: film.poster ? `url(${film.poster}) center/cover` : 'var(--bg-tertiary)',
                                borderRadius: 'var(--radius-md)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '3rem',
                                cursor: 'pointer',
                                position: 'relative',
                                overflow: 'hidden',
                                border: '2px solid var(--border-color)',
                                transition: 'border-color var(--transition-fast)'
                            }}
                            title="Click to edit film details"
                            onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--gold-primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                        >
                            {!film.poster && '🎬'}
                            <div style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                padding: 'var(--spacing-xs)',
                                background: 'rgba(0,0,0,0.7)',
                                fontSize: '0.75rem',
                                textAlign: 'center',
                                color: 'var(--text-secondary)'
                            }}>
                                ✏️ Edit
                            </div>
                        </div>

                        <div className="flex-1">
                            <div className="flex justify-between items-start mb-md">
                                <div>
                                    <h1 style={{ marginBottom: '0.5rem' }}>{film.title}</h1>
                                    <p className="text-muted">
                                        Directed by <span className="text-gold">{film.director}</span> • {film.year}
                                    </p>
                                </div>
                                <div className="flex gap-sm" style={{ fontSize: '0.875rem' }}>
                                    <button
                                        onClick={toggleSeen}
                                        title={film.seen ? 'Mark as unseen' : 'Mark as seen'}
                                        style={{
                                            background: film.seen ? 'var(--gold-primary)' : 'transparent',
                                            border: `1px solid ${film.seen ? 'var(--gold-primary)' : 'var(--border-color)'}`,
                                            borderRadius: 'var(--radius-sm)',
                                            padding: '0.25rem 0.5rem',
                                            color: film.seen ? 'var(--bg-primary)' : 'var(--text-secondary)',
                                            cursor: 'pointer',
                                            transition: 'all var(--transition-fast)',
                                            margin: '1rem 2rem',
                                        }}
                                    >
                                        {film.seen ? '✓ Seen' : 'Seen?'}
                                    </button>
                                </div>
                            </div>

                            <div className="flex gap-md mt-lg">
                                <div className="badge badge-gold">
                                    {nominations.length} nomination{nominations.length !== 1 ? 's' : ''}
                                </div>
                                {winCount > 0 && (
                                    <div className="badge badge-winner">
                                        👑 {winCount} win{winCount !== 1 ? 's' : ''}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Nominations List */}
                <div className="flex justify-between items-center mb-md">
                    <h2>Nominations</h2>
                    {availableCategories.length > 0 && (
                        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                            + Add Nomination
                        </button>
                    )}
                </div>

                {nominations.length === 0 ? (
                    <div className="empty-state">
                        <h3>No nominations for this film</h3>
                        {availableCategories.length > 0 && (
                            <button className="btn btn-primary mt-lg" onClick={() => setShowAddModal(true)}>
                                + Add Nomination
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-md">
                        {nominations.map(({ category, nomination }) => (
                            <div key={nomination.id} className="card">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-md">
                                        {nomination.isWinner && <span className="crown-icon" style={{ fontSize: '1.5rem' }}>👑</span>}
                                        <div>
                                            <Link href={`/oscars/${id}/category/${category.id}`}>
                                                <h4 style={{ marginBottom: '0.25rem' }}>{category.name}</h4>
                                            </Link>
                                            {nomination.nominees.length > 0 && (
                                                <p className="text-muted">{nomination.nominees.join(', ')}</p>
                                            )}
                                        </div>
                                        {nomination.isWinner && <span className="badge badge-winner">Winner</span>}
                                    </div>

                                    <div className="toggle-group">
                                        <button
                                            className={`toggle-btn ${nomination.m_think ? 'active' : ''}`}
                                            onClick={() => toggleNomination(category.id, nomination.id, 'm_think')}
                                            title="M thinks will win"
                                        >
                                            M 🤔
                                        </button>
                                        <button
                                            className={`toggle-btn ${nomination.m_want ? 'active green' : ''}`}
                                            onClick={() => toggleNomination(category.id, nomination.id, 'm_want')}
                                            title="M wants to win"
                                        >
                                            M ❤️
                                        </button>
                                        <button
                                            className={`toggle-btn ${nomination.t_think ? 'active' : ''}`}
                                            onClick={() => toggleNomination(category.id, nomination.id, 't_think')}
                                            title="T thinks will win"
                                        >
                                            T 🤔
                                        </button>
                                        <button
                                            className={`toggle-btn ${nomination.t_want ? 'active green' : ''}`}
                                            onClick={() => toggleNomination(category.id, nomination.id, 't_want')}
                                            title="T wants to win"
                                        >
                                            T ❤️
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Add Nomination Modal */}
                {showAddModal && (
                    <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h3 className="modal-title">Add Nomination for {film.title}</h3>
                                <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
                            </div>
                            <form onSubmit={handleAddNomination}>
                                <div className="form-group">
                                    <label className="form-label">Category</label>
                                    <select
                                        className="form-input"
                                        value={newNomination.categoryId}
                                        onChange={(e) => setNewNomination({ ...newNomination, categoryId: e.target.value })}
                                        required
                                    >
                                        <option value="">Select a category</option>
                                        {availableCategories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Nominees (comma-separated, optional)</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g., Mikey Madison"
                                        value={newNomination.nominees}
                                        onChange={(e) => setNewNomination({ ...newNomination, nominees: e.target.value })}
                                    />
                                </div>
                                <div className="flex gap-md mt-lg">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary">
                                        Add Nomination
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Edit Film Modal */}
                {showEditModal && (
                    <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h3 className="modal-title">Edit Film Details</h3>
                                <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
                            </div>
                            <form onSubmit={handleEditFilm}>
                                <div className="form-group">
                                    <label className="form-label">Title</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={editFormData.title}
                                        onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Year</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={editFormData.year}
                                        onChange={(e) => setEditFormData({ ...editFormData, year: parseInt(e.target.value) })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Director</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={editFormData.director}
                                        onChange={(e) => setEditFormData({ ...editFormData, director: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Poster URL</label>
                                    <input
                                        type="url"
                                        className="form-input"
                                        placeholder="https://example.com/poster.jpg"
                                        value={editFormData.poster}
                                        onChange={(e) => setEditFormData({ ...editFormData, poster: e.target.value })}
                                    />
                                    {editFormData.poster && (
                                        <div style={{ marginTop: 'var(--spacing-sm)' }}>
                                            <img
                                                src={editFormData.poster}
                                                alt="Poster preview"
                                                style={{
                                                    maxWidth: '100px',
                                                    maxHeight: '150px',
                                                    borderRadius: 'var(--radius-sm)',
                                                    border: '1px solid var(--border-color)'
                                                }}
                                                onError={(e) => e.currentTarget.style.display = 'none'}
                                            />
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-md mt-lg">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary">
                                        Save Changes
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

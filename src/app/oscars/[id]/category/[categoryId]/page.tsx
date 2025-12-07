'use client';

import { useState, useEffect, use } from 'react';
import { useOscar } from '@/lib/context';
import Link from 'next/link';
import { Oscar, Category, Film } from '@/types';

export default function CategoryPage({ params }: { params: Promise<{ id: string; categoryId: string }> }) {
    const { id, categoryId } = use(params);
    const { getOscar, films, updateNomination, deleteNomination, addNomination, refresh, loading } = useOscar();
    const [oscar, setOscar] = useState<Oscar | null>(null);
    const [category, setCategory] = useState<Category | null>(null);

    // Add film modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [newNomination, setNewNomination] = useState({ filmId: '', nominees: '' });

    useEffect(() => {
        loadData();
    }, [id, categoryId, loading]);

    const loadData = async () => {
        const data = await getOscar(id);
        if (data) {
            setOscar(data);
            const cat = data.categories.find(c => c.id === categoryId);
            setCategory(cat || null);
        }
    };

    const toggleNomination = async (nominationId: string, field: 'm_think' | 'm_want' | 't_think' | 't_want') => {
        const nomination = category?.nominations.find(n => n.id === nominationId);
        if (!nomination) return;

        await updateNomination(id, categoryId, nominationId, {
            [field]: !nomination[field]
        });
        await refresh();
        await loadData();
    };

    const setWinner = async (nominationId: string) => {
        if (!category) return;

        // First, unset all other winners
        for (const nom of category.nominations) {
            if (nom.isWinner) {
                await updateNomination(id, categoryId, nom.id, { isWinner: false });
            }
        }

        // Set the new winner
        const nomination = category.nominations.find(n => n.id === nominationId);
        if (nomination) {
            await updateNomination(id, categoryId, nominationId, { isWinner: !nomination.isWinner });
        }

        await refresh();
        await loadData();
    };

    const handleDelete = async (nominationId: string) => {
        if (confirm('Remove this nomination?')) {
            await deleteNomination(id, categoryId, nominationId);
            await refresh();
            await loadData();
        }
    };

    // Get films that are NOT already nominated in this category
    const getAvailableFilms = (): Film[] => {
        if (!category) return films;
        const nominatedFilmIds = new Set(category.nominations.map(n => n.filmId));
        return films.filter(f => !nominatedFilmIds.has(f.id));
    };

    const handleAddFilm = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newNomination.filmId) return;

        await addNomination(id, categoryId, {
            filmId: newNomination.filmId,
            nominees: newNomination.nominees.split(',').map(n => n.trim()).filter(n => n),
            m_think: false,
            m_want: false,
            t_think: false,
            t_want: false,
            isWinner: false,
        });

        setNewNomination({ filmId: '', nominees: '' });
        setShowAddModal(false);
        await refresh();
        await loadData();
    };

    if (loading || !oscar || !category) {
        return (
            <div className="page">
                <div className="container loading">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    const availableFilms = getAvailableFilms();

    return (
        <div className="page">
            <div className="container">
                {/* Header */}
                <header className="mb-lg">
                    <Link href={`/oscars/${id}`} className="text-muted mb-md" style={{ display: 'inline-block' }}>
                        ← Back to {oscar.title}
                    </Link>
                    <div className="flex justify-between items-center mt-md">
                        <div>
                            <span className="badge badge-gold mb-sm">{oscar.year}</span>
                            <h1>{category.name}</h1>
                            <p className="text-muted mt-sm">{category.nominations.length} nominees</p>
                        </div>
                        {availableFilms.length > 0 && (
                            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                                + Add Film
                            </button>
                        )}
                    </div>
                </header>

                {/* Nominees List */}
                {category.nominations.length === 0 ? (
                    <div className="empty-state">
                        <h3>No nominations in this category</h3>
                        <p>{availableFilms.length > 0 ? 'Add films to this category.' : 'Create some films first from the Oscar page.'}</p>
                        {availableFilms.length > 0 && (
                            <button className="btn btn-primary mt-lg" onClick={() => setShowAddModal(true)}>
                                + Add Film
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-md">
                        {category.nominations.map((nomination) => {
                            const film = films.find(f => f.id === nomination.filmId);
                            return (
                                <div key={nomination.id} className="card">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-md">
                                            {nomination.isWinner && <span className="crown-icon" style={{ fontSize: '1.5rem' }}>👑</span>}
                                            <div>
                                                <Link href={`/oscars/${id}/film/${film?.id}`}>
                                                    <h3 style={{ marginBottom: '0.25rem' }}>{film?.title || 'Unknown Film'}</h3>
                                                </Link>
                                                {nomination.nominees.length > 0 && (
                                                    <p className="text-muted">{nomination.nominees.join(', ')}</p>
                                                )}
                                                <p className="text-muted" style={{ fontSize: '0.875rem' }}>
                                                    Directed by {film?.director} • {film?.year}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-lg">
                                            {/* Toggle buttons */}
                                            <div className="toggle-group">
                                                <button
                                                    className={`toggle-btn ${nomination.m_think ? 'active' : ''}`}
                                                    onClick={() => toggleNomination(nomination.id, 'm_think')}
                                                    title="M thinks will win"
                                                >
                                                    M 🤔
                                                </button>
                                                <button
                                                    className={`toggle-btn ${nomination.m_want ? 'active green' : ''}`}
                                                    onClick={() => toggleNomination(nomination.id, 'm_want')}
                                                    title="M wants to win"
                                                >
                                                    M ❤️
                                                </button>
                                                <button
                                                    className={`toggle-btn ${nomination.t_think ? 'active' : ''}`}
                                                    onClick={() => toggleNomination(nomination.id, 't_think')}
                                                    title="T thinks will win"
                                                >
                                                    T 🤔
                                                </button>
                                                <button
                                                    className={`toggle-btn ${nomination.t_want ? 'active green' : ''}`}
                                                    onClick={() => toggleNomination(nomination.id, 't_want')}
                                                    title="T wants to win"
                                                >
                                                    T ❤️
                                                </button>
                                            </div>

                                            {/* Winner button */}
                                            <button
                                                className={`btn btn-sm ${nomination.isWinner ? 'btn-primary' : 'btn-secondary'}`}
                                                onClick={() => setWinner(nomination.id)}
                                                title={nomination.isWinner ? 'Remove winner' : 'Set as winner'}
                                            >
                                                👑 {nomination.isWinner ? 'Winner!' : 'Set Winner'}
                                            </button>

                                            {/* Delete button */}
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => handleDelete(nomination.id)}
                                                title="Remove nomination"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Legend */}
                <div className="card mt-lg" style={{ background: 'var(--bg-secondary)' }}>
                    <h4 className="mb-md">Legend</h4>
                    <div className="flex gap-lg flex-wrap">
                        <div className="flex items-center gap-sm">
                            <span className="toggle-btn active">M 🤔</span>
                            <span className="text-muted">M thinks will win</span>
                        </div>
                        <div className="flex items-center gap-sm">
                            <span className="toggle-btn active green">M ❤️</span>
                            <span className="text-muted">M wants to win</span>
                        </div>
                        <div className="flex items-center gap-sm">
                            <span className="toggle-btn active">T 🤔</span>
                            <span className="text-muted">T thinks will win</span>
                        </div>
                        <div className="flex items-center gap-sm">
                            <span className="toggle-btn active green">T ❤️</span>
                            <span className="text-muted">T wants to win</span>
                        </div>
                    </div>
                </div>

                {/* Add Film Modal */}
                {showAddModal && (
                    <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h3 className="modal-title">Add Film to {category.name}</h3>
                                <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
                            </div>
                            <form onSubmit={handleAddFilm}>
                                <div className="form-group">
                                    <label className="form-label">Film</label>
                                    <select
                                        className="form-input"
                                        value={newNomination.filmId}
                                        onChange={(e) => setNewNomination({ ...newNomination, filmId: e.target.value })}
                                        required
                                    >
                                        <option value="">Select a film</option>
                                        {availableFilms.map((film) => (
                                            <option key={film.id} value={film.id}>{film.title} ({film.year})</option>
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
                                        Add Film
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

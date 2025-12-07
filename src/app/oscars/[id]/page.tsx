'use client';

import { useState, useEffect, use } from 'react';
import { useOscar } from '@/lib/context';
import Link from 'next/link';
import { Oscar, Film, Category, Nomination } from '@/types';

interface FilmWithNominations {
    film: Film;
    nominationCount: number;
    nominations: { category: Category; nomination: Nomination }[];
}

interface NominationEntry {
    categoryId: string;
    nominees: string;
}

export default function OscarDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { getOscar, films, addCategory, addNomination, createFilm, refresh, loading } = useOscar();
    const [oscar, setOscar] = useState<Oscar | null>(null);
    const [viewMode, setViewMode] = useState<'films' | 'categories'>('films');
    const [searchQuery, setSearchQuery] = useState('');
    const [categorySearchQuery, setCategorySearchQuery] = useState('');
    const [expandedFilm, setExpandedFilm] = useState<string | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

    // Modal states
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showFilmModal, setShowFilmModal] = useState(false);
    const [categoryFormData, setCategoryFormData] = useState({ name: '' });

    // Enhanced film form with multiple nominations
    const [filmFormData, setFilmFormData] = useState({
        title: '',
        year: new Date().getFullYear(),
        director: '',
        poster: '',
    });
    const [nominationEntries, setNominationEntries] = useState<NominationEntry[]>([
        { categoryId: '', nominees: '' }
    ]);

    useEffect(() => {
        loadOscar();
    }, [id, loading]);

    const loadOscar = async () => {
        const data = await getOscar(id);
        setOscar(data || null);
    };

    // Get films sorted by nomination count
    const getFilmsBySortedNominations = (): FilmWithNominations[] => {
        if (!oscar) return [];

        const filmNominationMap = new Map<string, { category: Category; nomination: Nomination }[]>();

        for (const category of oscar.categories) {
            for (const nomination of category.nominations) {
                const existing = filmNominationMap.get(nomination.filmId) || [];
                existing.push({ category, nomination });
                filmNominationMap.set(nomination.filmId, existing);
            }
        }

        const results: FilmWithNominations[] = [];

        for (const [filmId, nominations] of filmNominationMap) {
            const film = films.find(f => f.id === filmId);
            if (film) {
                results.push({
                    film,
                    nominationCount: nominations.length,
                    nominations
                });
            }
        }

        results.sort((a, b) => b.nominationCount - a.nominationCount);
        return results;
    };

    const filteredFilms = getFilmsBySortedNominations().filter(item =>
        item.film.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredCategories = oscar?.categories.filter(cat =>
        cat.name.toLowerCase().includes(categorySearchQuery.toLowerCase())
    ) || [];

    const handleAddCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        await addCategory(id, { name: categoryFormData.name, nominations: [] });
        setCategoryFormData({ name: '' });
        setShowCategoryModal(false);
        await loadOscar();
    };

    const addNominationEntry = () => {
        setNominationEntries([...nominationEntries, { categoryId: '', nominees: '' }]);
    };

    const removeNominationEntry = (index: number) => {
        if (nominationEntries.length > 1) {
            setNominationEntries(nominationEntries.filter((_, i) => i !== index));
        }
    };

    const updateNominationEntry = (index: number, field: keyof NominationEntry, value: string) => {
        const updated = [...nominationEntries];
        updated[index] = { ...updated[index], [field]: value };
        setNominationEntries(updated);
    };

    const handleAddFilm = async (e: React.FormEvent) => {
        e.preventDefault();

        // Create or find film
        let film = films.find(f =>
            f.title.toLowerCase() === filmFormData.title.toLowerCase() &&
            f.year === filmFormData.year
        );

        if (!film) {
            film = await createFilm({
                title: filmFormData.title,
                year: filmFormData.year,
                director: filmFormData.director,
                poster: filmFormData.poster || undefined,
                seen: false,
            });
        }

        // Add all nomination entries
        for (const entry of nominationEntries) {
            if (entry.categoryId && film) {
                await addNomination(id, entry.categoryId, {
                    filmId: film.id,
                    nominees: entry.nominees.split(',').map(n => n.trim()).filter(n => n),
                    m_think: false,
                    m_want: false,
                    t_think: false,
                    t_want: false,
                    isWinner: false,
                });
            }
        }

        // Reset form
        setFilmFormData({ title: '', year: new Date().getFullYear(), director: '', poster: '' });
        setNominationEntries([{ categoryId: '', nominees: '' }]);
        setShowFilmModal(false);
        await refresh();
        await loadOscar();
    };

    const resetFilmModal = () => {
        setFilmFormData({ title: '', year: new Date().getFullYear(), director: '', poster: '' });
        setNominationEntries([{ categoryId: '', nominees: '' }]);
        setShowFilmModal(false);
    };

    if (loading || !oscar) {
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
                <header className="mb-lg">
                    <Link href="/" className="text-muted mb-md" style={{ display: 'inline-block' }}>
                        ← Back to Home
                    </Link>
                    <div className="flex justify-between items-center mt-md">
                        <div>
                            <span className="badge badge-gold mb-sm">{oscar.year}</span>
                            <h1>{oscar.title}</h1>
                        </div>
                        <div className="flex gap-md">
                            <button className="btn btn-secondary" onClick={() => setShowCategoryModal(true)}>
                                + Add Category
                            </button>
                            <button className="btn btn-primary" onClick={() => setShowFilmModal(true)}>
                                + Add Film
                            </button>
                        </div>
                    </div>
                </header>

                {/* Tabs */}
                <div className="tabs">
                    <button
                        className={`tab ${viewMode === 'films' ? 'active' : ''}`}
                        onClick={() => setViewMode('films')}
                    >
                        By Film
                    </button>
                    <button
                        className={`tab ${viewMode === 'categories' ? 'active' : ''}`}
                        onClick={() => setViewMode('categories')}
                    >
                        By Category
                    </button>
                </div>

                {/* Search Bar - Now shown for both views */}
                <div className="search-bar">
                    <span className="search-icon">🔍</span>
                    <input
                        type="text"
                        placeholder={viewMode === 'films' ? "Search films..." : "Search categories..."}
                        value={viewMode === 'films' ? searchQuery : categorySearchQuery}
                        onChange={(e) => viewMode === 'films'
                            ? setSearchQuery(e.target.value)
                            : setCategorySearchQuery(e.target.value)
                        }
                    />
                </div>

                {/* Content */}
                {viewMode === 'films' ? (
                    /* Films View */
                    filteredFilms.length === 0 ? (
                        <div className="empty-state">
                            <h3>No films nominated yet</h3>
                            <p>Add categories and films to start tracking!</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-md">
                            {filteredFilms.map(({ film, nominationCount, nominations }) => (
                                <div key={film.id} className="accordion-item">
                                    <div
                                        className="accordion-header"
                                        onClick={() => setExpandedFilm(expandedFilm === film.id ? null : film.id)}
                                    >
                                        <div className="flex items-center gap-md">
                                            <h4>{film.title}</h4>
                                            <span className="badge badge-gold">{nominationCount} nominations</span>
                                            {film.seen && <span className="badge">✓ Seen</span>}
                                        </div>
                                        <span>{expandedFilm === film.id ? '▲' : '▼'}</span>
                                    </div>
                                    {expandedFilm === film.id && (
                                        <div className="accordion-content">
                                            <div className="flex gap-md mb-md text-muted">
                                                <span>Directed by {film.director}</span>
                                                <span>•</span>
                                                <span>{film.year}</span>
                                            </div>
                                            <div className="flex flex-col gap-sm">
                                                {nominations.map(({ category, nomination }) => (
                                                    <Link
                                                        href={`/oscars/${id}/category/${category.id}`}
                                                        key={nomination.id}
                                                        className="flex justify-between items-center card"
                                                        style={{ padding: 'var(--spacing-sm) var(--spacing-md)' }}
                                                    >
                                                        <div className="flex items-center gap-md">
                                                            {nomination.isWinner && <span className="crown-icon">👑</span>}
                                                            <span>{category.name}</span>
                                                            {nomination.nominees.length > 0 && (
                                                                <span className="text-muted">{nomination.nominees.join(', ')}</span>
                                                            )}
                                                        </div>
                                                        <div className="toggle-group">
                                                            <span className={`toggle-btn ${nomination.m_think ? 'active' : ''}`}>M 🤔</span>
                                                            <span className={`toggle-btn ${nomination.m_want ? 'active green' : ''}`}>M ❤️</span>
                                                            <span className={`toggle-btn ${nomination.t_think ? 'active' : ''}`}>T 🤔</span>
                                                            <span className={`toggle-btn ${nomination.t_want ? 'active green' : ''}`}>T ❤️</span>
                                                        </div>
                                                    </Link>
                                                ))}
                                            </div>
                                            <Link href={`/oscars/${id}/film/${film.id}`} className="btn btn-secondary mt-md">
                                                View Film Details →
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    /* Categories View */
                    filteredCategories.length === 0 ? (
                        <div className="empty-state">
                            <h3>{oscar.categories.length === 0 ? 'No categories yet' : 'No matching categories'}</h3>
                            <p>{oscar.categories.length === 0 ? 'Add categories to start organizing nominations!' : 'Try a different search term.'}</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-md">
                            {filteredCategories.map((category) => (
                                <div key={category.id} className="accordion-item">
                                    <div
                                        className="accordion-header"
                                        onClick={() => setExpandedCategory(expandedCategory === category.id ? null : category.id)}
                                    >
                                        <div className="flex items-center gap-md">
                                            <h4>{category.name}</h4>
                                            <span className="badge">{category.nominations.length} nominees</span>
                                        </div>
                                        <span>{expandedCategory === category.id ? '▲' : '▼'}</span>
                                    </div>
                                    {expandedCategory === category.id && (
                                        <div className="accordion-content">
                                            {category.nominations.length === 0 ? (
                                                <p className="text-muted">No nominations in this category yet.</p>
                                            ) : (
                                                <div className="flex flex-col gap-sm">
                                                    {category.nominations.map((nomination) => {
                                                        const film = films.find(f => f.id === nomination.filmId);
                                                        return (
                                                            <div
                                                                key={nomination.id}
                                                                className="flex justify-between items-center card"
                                                                style={{ padding: 'var(--spacing-sm) var(--spacing-md)' }}
                                                            >
                                                                <div className="flex items-center gap-md">
                                                                    {nomination.isWinner && <span className="crown-icon">👑</span>}
                                                                    <span className="font-bold">{film?.title || 'Unknown Film'}</span>
                                                                    {nomination.nominees.length > 0 && (
                                                                        <span className="text-muted">({nomination.nominees.join(', ')})</span>
                                                                    )}
                                                                </div>
                                                                <div className="toggle-group">
                                                                    <span className={`toggle-btn ${nomination.m_think ? 'active' : ''}`}>M 🤔</span>
                                                                    <span className={`toggle-btn ${nomination.m_want ? 'active green' : ''}`}>M ❤️</span>
                                                                    <span className={`toggle-btn ${nomination.t_think ? 'active' : ''}`}>T 🤔</span>
                                                                    <span className={`toggle-btn ${nomination.t_want ? 'active green' : ''}`}>T ❤️</span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                            <Link href={`/oscars/${id}/category/${category.id}`} className="btn btn-secondary mt-md">
                                                Manage Category →
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )
                )}

                {/* Add Category Modal */}
                {showCategoryModal && (
                    <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h3 className="modal-title">Add Category</h3>
                                <button className="modal-close" onClick={() => setShowCategoryModal(false)}>×</button>
                            </div>
                            <form onSubmit={handleAddCategory}>
                                <div className="form-group">
                                    <label className="form-label">Category Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g., Best Picture"
                                        value={categoryFormData.name}
                                        onChange={(e) => setCategoryFormData({ name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="flex gap-md mt-lg">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary">
                                        Add Category
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Add Film Modal - Enhanced with multiple nominations */}
                {showFilmModal && (
                    <div className="modal-overlay" onClick={resetFilmModal}>
                        <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                            <div className="modal-header">
                                <h3 className="modal-title">Add Film with Nominations</h3>
                                <button className="modal-close" onClick={resetFilmModal}>×</button>
                            </div>
                            <form onSubmit={handleAddFilm}>
                                {/* Film Details Section */}
                                <div style={{
                                    background: 'var(--bg-tertiary)',
                                    padding: 'var(--spacing-md)',
                                    borderRadius: 'var(--radius-md)',
                                    marginBottom: 'var(--spacing-lg)'
                                }}>
                                    <h4 style={{ marginBottom: 'var(--spacing-md)', color: 'var(--gold-primary)' }}>Film Details</h4>
                                    <div className="form-group">
                                        <label className="form-label">Film Title</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="e.g., Anora"
                                            value={filmFormData.title}
                                            onChange={(e) => setFilmFormData({ ...filmFormData, title: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
                                        <div className="form-group">
                                            <label className="form-label">Year</label>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={filmFormData.year}
                                                onChange={(e) => setFilmFormData({ ...filmFormData, year: parseInt(e.target.value) })}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Director</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="e.g., Sean Baker"
                                                value={filmFormData.director}
                                                onChange={(e) => setFilmFormData({ ...filmFormData, director: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Poster URL (optional)</label>
                                        <input
                                            type="url"
                                            className="form-input"
                                            placeholder="https://example.com/poster.jpg"
                                            value={filmFormData.poster}
                                            onChange={(e) => setFilmFormData({ ...filmFormData, poster: e.target.value })}
                                        />
                                    </div>
                                </div>

                                {/* Nominations Section */}
                                <div>
                                    <h4 style={{ marginBottom: 'var(--spacing-md)', color: 'var(--gold-primary)' }}>Nominations</h4>

                                    {nominationEntries.map((entry, index) => (
                                        <div
                                            key={index}
                                            style={{
                                                background: 'var(--bg-tertiary)',
                                                padding: 'var(--spacing-md)',
                                                borderRadius: 'var(--radius-md)',
                                                marginBottom: 'var(--spacing-md)',
                                                border: '1px solid var(--border-color)'
                                            }}
                                        >
                                            <div className="flex justify-between items-center mb-md">
                                                <span className="text-muted" style={{ fontSize: '0.875rem' }}>Nomination {index + 1}</span>
                                                {nominationEntries.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => removeNominationEntry(index)}
                                                        title="Remove nomination"
                                                    >
                                                        ✕
                                                    </button>
                                                )}
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Category</label>
                                                <select
                                                    className="form-input"
                                                    value={entry.categoryId}
                                                    onChange={(e) => updateNominationEntry(index, 'categoryId', e.target.value)}
                                                    required
                                                >
                                                    <option value="">Select a category</option>
                                                    {oscar.categories.map((cat) => (
                                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="form-group" style={{ marginBottom: 0 }}>
                                                <label className="form-label">Nominees (comma-separated, optional)</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder="e.g., Mikey Madison, Yura Borisov"
                                                    value={entry.nominees}
                                                    onChange={(e) => updateNominationEntry(index, 'nominees', e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    ))}

                                    {/* Add another nomination button */}
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={addNominationEntry}
                                        style={{ width: '100%', marginBottom: 'var(--spacing-lg)' }}
                                    >
                                        + Add Another Nomination
                                    </button>
                                </div>

                                <div className="flex gap-md">
                                    <button type="button" className="btn btn-secondary" onClick={resetFilmModal}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary">
                                        Add Film & Nominations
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

'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Oscar, Film, Category, Nomination } from '@/types';
import * as storage from './storage';

interface OscarContextType {
    // Data
    oscars: Oscar[];
    films: Film[];
    loading: boolean;

    // Oscar operations
    createOscar: (oscar: Omit<Oscar, 'id'>) => Promise<Oscar>;
    updateOscar: (id: string, updates: Partial<Oscar>) => Promise<Oscar | undefined>;
    deleteOscar: (id: string) => Promise<boolean>;
    getOscar: (id: string) => Promise<Oscar | undefined>;

    // Film operations
    createFilm: (film: Omit<Film, 'id'>) => Promise<Film>;
    updateFilm: (id: string, updates: Partial<Film>) => Promise<Film | undefined>;
    deleteFilm: (id: string) => Promise<boolean>;
    getFilm: (id: string) => Promise<Film | undefined>;

    // Category operations
    addCategory: (oscarId: string, category: Omit<Category, 'id'>) => Promise<Category | undefined>;
    updateCategory: (oscarId: string, categoryId: string, updates: Partial<Category>) => Promise<Category | undefined>;
    deleteCategory: (oscarId: string, categoryId: string) => Promise<boolean>;

    // Nomination operations
    addNomination: (oscarId: string, categoryId: string, nomination: Omit<Nomination, 'id'>) => Promise<Nomination | undefined>;
    updateNomination: (oscarId: string, categoryId: string, nominationId: string, updates: Partial<Nomination>) => Promise<Nomination | undefined>;
    deleteNomination: (oscarId: string, categoryId: string, nominationId: string) => Promise<boolean>;

    // Helpers
    getFilmNominations: (oscarId: string, filmId: string) => Promise<{ category: Category; nomination: Nomination }[]>;
    getFilmsBySortedNominations: (oscarId: string) => Promise<{ film: Film; nominationCount: number; nominations: { category: Category; nomination: Nomination }[] }[]>;

    // Refresh data
    refresh: () => Promise<void>;
}

const OscarContext = createContext<OscarContextType | undefined>(undefined);

export function OscarProvider({ children }: { children: React.ReactNode }) {
    const [oscars, setOscars] = useState<Oscar[]>([]);
    const [films, setFilms] = useState<Film[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        const data = await storage.getData();
        setOscars(data.oscars);
        setFilms(data.films);
        setLoading(false);
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const contextValue: OscarContextType = {
        oscars,
        films,
        loading,

        createOscar: async (oscar) => {
            const result = await storage.createOscar(oscar);
            await refresh();
            return result;
        },
        updateOscar: async (id, updates) => {
            const result = await storage.updateOscar(id, updates);
            await refresh();
            return result;
        },
        deleteOscar: async (id) => {
            const result = await storage.deleteOscar(id);
            await refresh();
            return result;
        },
        getOscar: storage.getOscar,

        createFilm: async (film) => {
            const result = await storage.createFilm(film);
            await refresh();
            return result;
        },
        updateFilm: async (id, updates) => {
            const result = await storage.updateFilm(id, updates);
            await refresh();
            return result;
        },
        deleteFilm: async (id) => {
            const result = await storage.deleteFilm(id);
            await refresh();
            return result;
        },
        getFilm: storage.getFilm,

        addCategory: async (oscarId, category) => {
            const result = await storage.addCategory(oscarId, category);
            await refresh();
            return result;
        },
        updateCategory: async (oscarId, categoryId, updates) => {
            const result = await storage.updateCategory(oscarId, categoryId, updates);
            await refresh();
            return result;
        },
        deleteCategory: async (oscarId, categoryId) => {
            const result = await storage.deleteCategory(oscarId, categoryId);
            await refresh();
            return result;
        },

        addNomination: async (oscarId, categoryId, nomination) => {
            const result = await storage.addNomination(oscarId, categoryId, nomination);
            await refresh();
            return result;
        },
        updateNomination: async (oscarId, categoryId, nominationId, updates) => {
            const result = await storage.updateNomination(oscarId, categoryId, nominationId, updates);
            await refresh();
            return result;
        },
        deleteNomination: async (oscarId, categoryId, nominationId) => {
            const result = await storage.deleteNomination(oscarId, categoryId, nominationId);
            await refresh();
            return result;
        },

        getFilmNominations: storage.getFilmNominations,
        getFilmsBySortedNominations: storage.getFilmsBySortedNominations,

        refresh,
    };

    return (
        <OscarContext.Provider value={contextValue}>
            {children}
        </OscarContext.Provider>
    );
}

export function useOscar() {
    const context = useContext(OscarContext);
    if (context === undefined) {
        throw new Error('useOscar must be used within an OscarProvider');
    }
    return context;
}

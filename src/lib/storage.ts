// File-based data persistence layer using API routes
import { Oscar, Film, OscarTrackerData, Category, Nomination } from '@/types';

const API_BASE = '/api/data';

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Fetch all data from the JSON file via API
export async function getData(): Promise<OscarTrackerData> {
  try {
    const response = await fetch(API_BASE);
    if (!response.ok) {
      throw new Error('Failed to fetch data');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching data:', error);
    return { oscars: [], films: [] };
  }
}

// Save all data to the JSON file via API
export async function saveData(data: OscarTrackerData): Promise<void> {
  try {
    await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// Oscar CRUD operations
export async function getOscars(): Promise<Oscar[]> {
  const data = await getData();
  return data.oscars;
}

export async function getOscar(id: string): Promise<Oscar | undefined> {
  const data = await getData();
  return data.oscars.find(o => o.id === id);
}

export async function createOscar(oscar: Omit<Oscar, 'id'>): Promise<Oscar> {
  const data = await getData();
  const newOscar: Oscar = { ...oscar, id: generateId() };
  data.oscars.push(newOscar);
  await saveData(data);
  return newOscar;
}

export async function updateOscar(id: string, updates: Partial<Oscar>): Promise<Oscar | undefined> {
  const data = await getData();
  const index = data.oscars.findIndex(o => o.id === id);
  if (index === -1) return undefined;
  
  data.oscars[index] = { ...data.oscars[index], ...updates };
  await saveData(data);
  return data.oscars[index];
}

export async function deleteOscar(id: string): Promise<boolean> {
  const data = await getData();
  const index = data.oscars.findIndex(o => o.id === id);
  if (index === -1) return false;
  
  data.oscars.splice(index, 1);
  await saveData(data);
  return true;
}

// Film CRUD operations
export async function getFilms(): Promise<Film[]> {
  const data = await getData();
  return data.films;
}

export async function getFilm(id: string): Promise<Film | undefined> {
  const data = await getData();
  return data.films.find(f => f.id === id);
}

export async function createFilm(film: Omit<Film, 'id'>): Promise<Film> {
  const data = await getData();
  const newFilm: Film = { ...film, id: generateId() };
  data.films.push(newFilm);
  await saveData(data);
  return newFilm;
}

export async function updateFilm(id: string, updates: Partial<Film>): Promise<Film | undefined> {
  const data = await getData();
  const index = data.films.findIndex(f => f.id === id);
  if (index === -1) return undefined;
  
  data.films[index] = { ...data.films[index], ...updates };
  await saveData(data);
  return data.films[index];
}

export async function deleteFilm(id: string): Promise<boolean> {
  const data = await getData();
  const index = data.films.findIndex(f => f.id === id);
  if (index === -1) return false;
  
  data.films.splice(index, 1);
  await saveData(data);
  return true;
}

// Category operations (within an Oscar)
export async function addCategory(oscarId: string, category: Omit<Category, 'id'>): Promise<Category | undefined> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return undefined;
  
  const newCategory: Category = { ...category, id: generateId() };
  oscar.categories.push(newCategory);
  await saveData(data);
  return newCategory;
}

export async function updateCategory(oscarId: string, categoryId: string, updates: Partial<Category>): Promise<Category | undefined> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return undefined;
  
  const categoryIndex = oscar.categories.findIndex(c => c.id === categoryId);
  if (categoryIndex === -1) return undefined;
  
  oscar.categories[categoryIndex] = { ...oscar.categories[categoryIndex], ...updates };
  await saveData(data);
  return oscar.categories[categoryIndex];
}

export async function deleteCategory(oscarId: string, categoryId: string): Promise<boolean> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return false;
  
  const categoryIndex = oscar.categories.findIndex(c => c.id === categoryId);
  if (categoryIndex === -1) return false;
  
  oscar.categories.splice(categoryIndex, 1);
  await saveData(data);
  return true;
}

// Nomination operations (within a Category)
export async function addNomination(oscarId: string, categoryId: string, nomination: Omit<Nomination, 'id'>): Promise<Nomination | undefined> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return undefined;
  
  const category = oscar.categories.find(c => c.id === categoryId);
  if (!category) return undefined;
  
  const newNomination: Nomination = { ...nomination, id: generateId() };
  category.nominations.push(newNomination);
  await saveData(data);
  return newNomination;
}

export async function updateNomination(
  oscarId: string, 
  categoryId: string, 
  nominationId: string, 
  updates: Partial<Nomination>
): Promise<Nomination | undefined> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return undefined;
  
  const category = oscar.categories.find(c => c.id === categoryId);
  if (!category) return undefined;
  
  const nominationIndex = category.nominations.findIndex(n => n.id === nominationId);
  if (nominationIndex === -1) return undefined;
  
  category.nominations[nominationIndex] = { ...category.nominations[nominationIndex], ...updates };
  await saveData(data);
  return category.nominations[nominationIndex];
}

export async function deleteNomination(oscarId: string, categoryId: string, nominationId: string): Promise<boolean> {
  const data = await getData();
  const oscar = data.oscars.find(o => o.id === oscarId);
  if (!oscar) return false;
  
  const category = oscar.categories.find(c => c.id === categoryId);
  if (!category) return false;
  
  const nominationIndex = category.nominations.findIndex(n => n.id === nominationId);
  if (nominationIndex === -1) return false;
  
  category.nominations.splice(nominationIndex, 1);
  await saveData(data);
  return true;
}

// Helper: Get all nominations for a film within an Oscar
export async function getFilmNominations(oscarId: string, filmId: string): Promise<{ category: Category; nomination: Nomination }[]> {
  const oscar = await getOscar(oscarId);
  if (!oscar) return [];
  
  const results: { category: Category; nomination: Nomination }[] = [];
  
  for (const category of oscar.categories) {
    for (const nomination of category.nominations) {
      if (nomination.filmId === filmId) {
        results.push({ category, nomination });
      }
    }
  }
  
  return results;
}

// Helper: Get films sorted by nomination count
export async function getFilmsBySortedNominations(oscarId: string): Promise<{ film: Film; nominationCount: number; nominations: { category: Category; nomination: Nomination }[] }[]> {
  const oscar = await getOscar(oscarId);
  const films = await getFilms();
  if (!oscar) return [];
  
  // Get all film IDs that have nominations in this Oscar
  const filmNominationMap = new Map<string, { category: Category; nomination: Nomination }[]>();
  
  for (const category of oscar.categories) {
    for (const nomination of category.nominations) {
      const existing = filmNominationMap.get(nomination.filmId) || [];
      existing.push({ category, nomination });
      filmNominationMap.set(nomination.filmId, existing);
    }
  }
  
  // Build result array
  const results: { film: Film; nominationCount: number; nominations: { category: Category; nomination: Nomination }[] }[] = [];
  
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
  
  // Sort by nomination count (descending)
  results.sort((a, b) => b.nominationCount - a.nominationCount);
  
  return results;
}

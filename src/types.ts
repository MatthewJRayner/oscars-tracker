// Core types for Oscar Tracker application

export interface Oscar {
  id: string;
  title: string;           // e.g., "97th Academy Awards"
  year: number;            // e.g., 2025
  categories: Category[];
}

export interface Category {
  id: string;
  name: string;            // e.g., "Best Picture"
  nominations: Nomination[];
}

export interface Nomination {
  id: string;
  filmId: string;          // Reference to Film
  nominees: string[];      // For actor/director categories (person names, can be multiple)
  m_think: boolean;        // You think will win
  m_want: boolean;         // You want to win
  t_think: boolean;        // Partner thinks will win
  t_want: boolean;         // Partner wants to win
  isWinner: boolean;       // Actual winner (set after ceremony)
}

export interface Film {
  id: string;
  title: string;
  year: number;
  director: string;
  poster?: string;
  seen: boolean;
}

// Data store structure
export interface OscarTrackerData {
  oscars: Oscar[];
  films: Film[];
}

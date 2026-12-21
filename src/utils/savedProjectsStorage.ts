export type SavedProjectSector = 'residential' | 'commercial' | 'industrial' | 'standalone';

export type CleaningPresetId = 'monthly' | 'quarterly_industrial' | 'unmaintained';
export type SummerHeatZoneId = 'mild_highlands' | 'standard_urban' | 'hot_valley_desert';

export interface SavedSolarProject {
  id: string;
  name: string;
  sector: SavedProjectSector;
  governorateNameAr: string;
  systemSizeKwp: number;
  annualYieldKwh: number;
  estimatedCapexJod: number;
  paybackYears: number | null;
  soilingLossPct: number;
  tempDeratingPct: number;
  cleaningPreset: CleaningPresetId;
  heatZone: SummerHeatZoneId;
  notes?: string;
  savedAtIso: string;
}

export const SAVED_PROJECTS_STORAGE_KEY = 'shams_saved_projects_v1';
const SAVED_PROJECTS_EVENT = 'shams-saved-projects-updated';

export function loadSavedProjects(): SavedSolarProject[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is SavedSolarProject =>
        Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.systemSizeKwp === 'number')
    );
  } catch {
    return [];
  }
}

export function saveProjectSnapshot(
  input: Omit<SavedSolarProject, 'id' | 'savedAtIso'>
): SavedSolarProject[] {
  const existing = loadSavedProjects();
  const newItem: SavedSolarProject = {
    ...input,
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    savedAtIso: new Date().toISOString(),
  };
  const updated = [newItem, ...existing].slice(0, 30);
  persistSavedProjects(updated);
  return updated;
}

export function deleteSavedProject(id: string): SavedSolarProject[] {
  const updated = loadSavedProjects().filter((p) => p.id !== id);
  persistSavedProjects(updated);
  return updated;
}

export function clearAllSavedProjects(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVED_PROJECTS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(SAVED_PROJECTS_EVENT));
  } catch {
    // ignore storage errors
  }
}

function persistSavedProjects(projects: SavedSolarProject[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    window.dispatchEvent(new CustomEvent(SAVED_PROJECTS_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function subscribeSavedProjects(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onCustom = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (e.key === SAVED_PROJECTS_STORAGE_KEY) callback();
  };
  window.addEventListener(SAVED_PROJECTS_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SAVED_PROJECTS_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

export function getSectorLabel(sector: SavedProjectSector, isEn: boolean): string {
  if (isEn) {
    switch (sector) {
      case 'residential':
        return 'Residential';
      case 'commercial':
        return 'Commercial';
      case 'industrial':
        return 'Industrial';
      default:
        return 'Standalone / General';
    }
  }
  switch (sector) {
    case 'residential':
      return 'منزلي';
    case 'commercial':
      return 'تجاري';
    case 'industrial':
      return 'صناعي';
    default:
      return 'حاسبة مستقلة';
  }
}

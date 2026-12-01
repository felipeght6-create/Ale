import {
  Client,
  CompanyProfile,
  DEFAULT_COMPANY_PROFILE,
  DEFAULT_SERVICE_CATALOG,
  Quote,
  ServiceTemplate,
} from '../types';

const KEYS = {
  QUOTES: 'ale_pinturas_quotes_v1',
  CLIENTS: 'ale_pinturas_clients_v1',
  TEMPLATES: 'ale_pinturas_templates_v1',
  COMPANY: 'ale_pinturas_company_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadLocalQuotes(): Quote[] {
  return readJson<Quote[]>(KEYS.QUOTES, []);
}

export function saveLocalQuotes(quotes: Quote[]): void {
  writeJson(KEYS.QUOTES, quotes);
}

export function loadLocalClients(): Client[] {
  return readJson<Client[]>(KEYS.CLIENTS, []);
}

export function saveLocalClients(clients: Client[]): void {
  writeJson(KEYS.CLIENTS, clients);
}

export function loadLocalTemplates(): ServiceTemplate[] {
  const existing = readJson<ServiceTemplate[] | null>(KEYS.TEMPLATES, null);
  if (existing && Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  const seeded: ServiceTemplate[] = DEFAULT_SERVICE_CATALOG.map((item, idx) => ({
    id: `local_tpl_${idx}`,
    ownerId: 'local',
    ...item,
  }));
  writeJson(KEYS.TEMPLATES, seeded);
  return seeded;
}

export function saveLocalTemplates(templates: ServiceTemplate[]): void {
  writeJson(KEYS.TEMPLATES, templates);
}

export function loadLocalCompany(): Omit<CompanyProfile, 'ownerId'> {
  return readJson<Omit<CompanyProfile, 'ownerId'>>(
    KEYS.COMPANY,
    DEFAULT_COMPANY_PROFILE
  );
}

export function saveLocalCompany(profile: Omit<CompanyProfile, 'ownerId'>): void {
  writeJson(KEYS.COMPANY, profile);
}

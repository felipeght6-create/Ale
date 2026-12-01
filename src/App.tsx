import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  FileText,
  Home,
  Menu,
  PaintRoller,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { CalculatorView, QuoteDraftState } from './components/CalculatorView';
import { ClientsView } from './components/ClientsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuotesHistoryView } from './components/QuotesHistoryView';
import { ServicesCatalogView } from './components/ServicesCatalogView';
import { SettingsView } from './components/SettingsView';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { auth, googleProvider } from './firebase';
import {
  removeClient,
  removeQuote,
  removeServiceTemplate,
  saveClient,
  saveCompanyProfile,
  saveQuote,
  saveServiceTemplate,
  seedInitialUserData,
  subscribeClients,
  subscribeCompanyProfile,
  subscribeQuotes,
  subscribeServiceTemplates,
  updateQuoteStatus,
} from './services/firestoreService';
import {
  loadLocalClients,
  loadLocalCompany,
  loadLocalQuotes,
  loadLocalTemplates,
  saveLocalClients,
  saveLocalCompany,
  saveLocalQuotes,
  saveLocalTemplates,
} from './services/localStore';
import {
  Client,
  CompanyProfile,
  Quote,
  QuoteExtra,
  QuoteStatus,
  ServiceCategory,
  ServiceTemplate,
} from './types';
import {
  calculateQuoteTotals,
  clampNonNegative,
  generateQuoteNumber,
} from './utils/formatters';
import { applyAppTheme, AppThemeId, loadSavedTheme } from './utils/themes';

type ActiveTab = 'home' | 'calculator' | 'services' | 'quotes' | 'clients' | 'settings';

const BRAND_LOGO_PATH = '/src/assets/images/ale_pinturas_logo_transparent.png';

function createFreshDraft(company: Omit<CompanyProfile, 'ownerId'>): QuoteDraftState {
  return {
    id: undefined,
    quoteNumber: generateQuoteNumber(),
    clientId: '',
    clientName: '',
    clientPhone: '',
    clientNeighborhood: '',
    clientAddress: '',
    propertyType: 'Casa',
    status: 'rascunho',
    cashRatePerM2: company.defaultCashRatePerM2,
    cardRatePerM2: company.defaultCardRatePerM2,
    installments: company.defaultInstallments,
    discountCash: 0,
    validityDays: company.defaultValidityDays,
    includeMaterials: false,
    materialsEstimate: 0,
    materials: [],
    areas: [],
    extras: [],
    observations:
      'Inclui proteção de pisos, móveis e rodapés com lona e fita crepe.\nLimpeza completa do ambiente após a finalização da pintura.',
  };
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appTheme, setAppTheme] = useState<AppThemeId>(() => loadSavedTheme());

  useEffect(() => {
    applyAppTheme(appTheme);
  }, [appTheme]);

  const [clients, setClients] = useState<Client[]>(() => loadLocalClients());
  const [quotes, setQuotes] = useState<Quote[]>(() => loadLocalQuotes());
  const [company, setCompany] = useState<Omit<CompanyProfile, 'ownerId'>>(() =>
    loadLocalCompany()
  );
  const [serviceTemplates, setServiceTemplates] = useState<ServiceTemplate[]>(() =>
    loadLocalTemplates()
  );

  const [draft, setDraft] = useState<QuoteDraftState>(() =>
    createFreshDraft(loadLocalCompany())
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Attach Firestore sync listeners only when authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    void seedInitialUserData(user.uid).catch((err) => {
      if (!cancelled) {
        console.error('Erro ao inicializar dados em nuvem:', err);
      }
    });

    const unsubClients = subscribeClients(user.uid, (cloudClients) => {
      if (cloudClients.length > 0) {
        setClients(cloudClients);
        saveLocalClients(cloudClients);
      }
    });
    const unsubQuotes = subscribeQuotes(user.uid, (cloudQuotes) => {
      if (cloudQuotes.length > 0) {
        setQuotes(cloudQuotes);
        saveLocalQuotes(cloudQuotes);
      }
    });
    const unsubCompany = subscribeCompanyProfile(user.uid, (profile) => {
      setCompany(profile);
      saveLocalCompany(profile);
    });
    const unsubTemplates = subscribeServiceTemplates(user.uid, (cloudTemplates) => {
      if (cloudTemplates.length > 0) {
        setServiceTemplates(cloudTemplates);
        saveLocalTemplates(cloudTemplates);
      }
    });

    return () => {
      cancelled = true;
      unsubClients();
      unsubQuotes();
      unsubCompany();
      unsubTemplates();
    };
  }, [authReady, user]);

  const handleConnectCloud = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleDisconnectCloud = async () => {
    await signOut(auth);
  };

  const handleNewQuote = () => {
    setDraft(createFreshDraft(company));
    setActiveTab('calculator');
    setMobileMenuOpen(false);
  };

  const handleSaveClientUnified = async (data: {
    id?: string;
    name: string;
    phone: string;
    neighborhood: string;
    address?: string;
    notes?: string;
  }): Promise<string> => {
    const cleanName = data.name.trim();
    if (!cleanName) throw new Error('O nome do cliente é obrigatório.');

    if (user) {
      const cloudId = await saveClient(user.uid, data);
      return cloudId;
    }

    const nowIso = new Date().toISOString();
    const id = data.id || `cli_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextClient: Client = {
      id,
      ownerId: 'local',
      name: cleanName,
      phone: data.phone.trim(),
      neighborhood: data.neighborhood.trim(),
      address: (data.address || '').trim(),
      notes: (data.notes || '').trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setClients((prev) => {
      const exists = prev.some((c) => c.id === id);
      const nextList = exists
        ? prev.map((c) => (c.id === id ? { ...c, ...nextClient, createdAt: c.createdAt } : c))
        : [nextClient, ...prev];
      nextList.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      saveLocalClients(nextList);
      return nextList;
    });

    return id;
  };

  const handleDeleteClientUnified = async (clientId: string): Promise<void> => {
    if (user) {
      await removeClient(clientId);
      return;
    }
    setClients((prev) => {
      const next = prev.filter((c) => c.id !== clientId);
      saveLocalClients(next);
      return next;
    });
  };

  const handleSaveQuote = async (currentDraft: QuoteDraftState): Promise<string | null> => {
    const safeName = currentDraft.clientName.trim();
    if (!safeName) {
      throw new Error('Informe o nome do cliente antes de salvar o orçamento.');
    }

    // Automatically register/link client if not yet linked
    let linkedClientId = currentDraft.clientId;
    if (user) {
      const cloudClient = clients.find(
        (c) => c.id === linkedClientId && c.ownerId === user.uid
      );
      if (!cloudClient) {
        const existingByName = clients.find(
          (c) =>
            c.ownerId === user.uid &&
            c.name.trim().toLowerCase() === safeName.toLowerCase()
        );
        linkedClientId = existingByName
          ? existingByName.id
          : await saveClient(user.uid, {
              name: safeName,
              phone: currentDraft.clientPhone,
              neighborhood: currentDraft.clientNeighborhood,
              address: currentDraft.clientAddress,
            });
      }
    } else if (!linkedClientId) {
      const existingMatch = clients.find(
        (c) =>
          c.name.trim().toLowerCase() === safeName.toLowerCase() &&
          (c.phone === currentDraft.clientPhone || !currentDraft.clientPhone)
      );
      linkedClientId = existingMatch
        ? existingMatch.id
        : await handleSaveClientUnified({
            name: safeName,
            phone: currentDraft.clientPhone,
            neighborhood: currentDraft.clientNeighborhood,
            address: currentDraft.clientAddress,
          });
    }

    const totals = calculateQuoteTotals({
      areas: currentDraft.areas,
      extras: currentDraft.extras,
      cashRatePerM2: currentDraft.cashRatePerM2,
      cardRatePerM2: currentDraft.cardRatePerM2,
      installments: currentDraft.installments,
      discountCash: currentDraft.discountCash,
      includeMaterials: currentDraft.includeMaterials,
      materialsEstimate: currentDraft.materialsEstimate,
      materials: currentDraft.materials,
    });

    const sanitizedMaterials = currentDraft.includeMaterials ? currentDraft.materials : [];

    let savedId = currentDraft.id;
    if (user) {
      savedId = await saveQuote(user.uid, {
        id: currentDraft.id,
        quoteNumber: currentDraft.quoteNumber,
        clientId: linkedClientId,
        clientName: safeName,
        clientPhone: currentDraft.clientPhone,
        clientNeighborhood: currentDraft.clientNeighborhood,
        clientAddress: currentDraft.clientAddress,
        propertyType: currentDraft.propertyType,
        status: currentDraft.status,
        cashRatePerM2: currentDraft.cashRatePerM2,
        cardRatePerM2: currentDraft.cardRatePerM2,
        installments: currentDraft.installments,
        discountCash: currentDraft.discountCash,
        validityDays: currentDraft.validityDays,
        includeMaterials: currentDraft.includeMaterials,
        materialsEstimate: totals.materialsTotal,
        materials: sanitizedMaterials,
        areas: currentDraft.areas,
        extras: currentDraft.extras,
        totalAreaM2: totals.totalAreaM2,
        paintingTotalCash: totals.paintingTotalCash,
        paintingTotalCard: totals.paintingTotalCard,
        extrasTotalCash: totals.extrasTotalCash,
        extrasTotalCard: totals.extrasTotalCard,
        grandTotalCash: totals.grandTotalCash,
        grandTotalCard: totals.grandTotalCard,
        installmentValue: totals.installmentValue,
        observations: currentDraft.observations,
      });
    } else {
      const nowIso = new Date().toISOString();
      savedId = currentDraft.id || `orc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const localRecord: Quote = {
        id: savedId,
        ownerId: 'local',
        quoteNumber: currentDraft.quoteNumber,
        clientId: linkedClientId,
        clientName: safeName,
        clientPhone: currentDraft.clientPhone,
        clientNeighborhood: currentDraft.clientNeighborhood,
        clientAddress: currentDraft.clientAddress,
        propertyType: currentDraft.propertyType,
        status: currentDraft.status,
        cashRatePerM2: currentDraft.cashRatePerM2,
        cardRatePerM2: currentDraft.cardRatePerM2,
        installments: currentDraft.installments,
        discountCash: currentDraft.discountCash,
        validityDays: currentDraft.validityDays,
        includeMaterials: currentDraft.includeMaterials,
        materialsEstimate: totals.materialsTotal,
        materials: sanitizedMaterials,
        areas: currentDraft.areas,
        extras: currentDraft.extras,
        totalAreaM2: totals.totalAreaM2,
        paintingTotalCash: totals.paintingTotalCash,
        paintingTotalCard: totals.paintingTotalCard,
        extrasTotalCash: totals.extrasTotalCash,
        extrasTotalCard: totals.extrasTotalCard,
        grandTotalCash: totals.grandTotalCash,
        grandTotalCard: totals.grandTotalCard,
        installmentValue: totals.installmentValue,
        observations: currentDraft.observations,
        createdAt: currentDraft.createdAt || nowIso,
        updatedAt: nowIso,
      };

      setQuotes((prev) => {
        const exists = prev.some((q) => q.id === savedId);
        const nextList = exists
          ? prev.map((q) => (q.id === savedId ? localRecord : q))
          : [localRecord, ...prev];
        saveLocalQuotes(nextList);
        return nextList;
      });
    }

    setDraft(createFreshDraft(company));

    return savedId || null;
  };

  const handleStatusChangeUnified = async (quoteId: string, status: QuoteStatus) => {
    if (user) {
      await updateQuoteStatus(quoteId, status);
      return;
    }
    setQuotes((prev) => {
      const next = prev.map((q) =>
        q.id === quoteId ? { ...q, status, updatedAt: new Date().toISOString() } : q
      );
      saveLocalQuotes(next);
      return next;
    });
  };

  const handleDeleteQuoteUnified = async (quoteId: string) => {
    if (user) {
      await removeQuote(quoteId);
      return;
    }
    setQuotes((prev) => {
      const next = prev.filter((q) => q.id !== quoteId);
      saveLocalQuotes(next);
      return next;
    });
  };

  const handleSaveTemplateUnified = async (data: {
    id?: string;
    name: string;
    category: ServiceCategory;
    unit: string;
    priceCash: number;
    priceCard: number;
  }): Promise<string> => {
    if (user) {
      return saveServiceTemplate(user.uid, data);
    }
    const id = data.id || `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record: ServiceTemplate = {
      id,
      ownerId: 'local',
      name: data.name.trim(),
      category: data.category,
      unit: data.unit.trim() || 'un',
      priceCash: data.priceCash,
      priceCard: data.priceCard,
    };
    setServiceTemplates((prev) => {
      const exists = prev.some((t) => t.id === id);
      const next = exists ? prev.map((t) => (t.id === id ? record : t)) : [...prev, record];
      saveLocalTemplates(next);
      return next;
    });
    return id;
  };

  const handleDeleteTemplateUnified = async (id: string) => {
    if (user) {
      await removeServiceTemplate(id);
      return;
    }
    setServiceTemplates((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveLocalTemplates(next);
      return next;
    });
  };

  const handleSaveProfileUnified = async (
    profile: Omit<CompanyProfile, 'ownerId' | 'updatedAt'>
  ) => {
    setCompany(profile);
    saveLocalCompany(profile);
    setDraft((prev) =>
      prev.id
        ? prev
        : {
            ...prev,
            cashRatePerM2: profile.defaultCashRatePerM2,
            cardRatePerM2: profile.defaultCardRatePerM2,
            installments: profile.defaultInstallments,
            validityDays: profile.defaultValidityDays,
          }
    );
    if (user) {
      await saveCompanyProfile(user.uid, profile);
    }
  };

  const handleOpenQuote = (quote: Quote) => {
    setDraft({
      id: quote.id,
      quoteNumber: quote.quoteNumber,
      clientId: quote.clientId || '',
      clientName: quote.clientName,
      clientPhone: quote.clientPhone,
      clientNeighborhood: quote.clientNeighborhood,
      clientAddress: quote.clientAddress || '',
      propertyType: quote.propertyType,
      status: quote.status,
      cashRatePerM2: quote.cashRatePerM2,
      cardRatePerM2: quote.cardRatePerM2,
      installments: quote.installments,
      discountCash: quote.discountCash,
      validityDays: quote.validityDays,
      includeMaterials: quote.includeMaterials,
      materialsEstimate: quote.materialsEstimate,
      materials: quote.materials || [],
      areas: quote.areas || [],
      extras: quote.extras || [],
      observations: quote.observations || '',
      createdAt: quote.createdAt,
    });
    setActiveTab('calculator');
  };

  const handleDuplicateQuote = (quote: Quote) => {
    setDraft({
      id: undefined,
      quoteNumber: generateQuoteNumber(),
      clientId: quote.clientId || '',
      clientName: quote.clientName,
      clientPhone: quote.clientPhone,
      clientNeighborhood: quote.clientNeighborhood,
      clientAddress: quote.clientAddress || '',
      propertyType: quote.propertyType,
      status: 'rascunho',
      cashRatePerM2: quote.cashRatePerM2,
      cardRatePerM2: quote.cardRatePerM2,
      installments: quote.installments,
      discountCash: quote.discountCash,
      validityDays: quote.validityDays,
      includeMaterials: quote.includeMaterials,
      materialsEstimate: quote.materialsEstimate,
      materials: (quote.materials || []).map((m) => ({
        ...m,
        id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      })),
      areas: (quote.areas || []).map((a) => ({
        ...a,
        id: `area_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      })),
      extras: (quote.extras || []).map((e) => ({
        ...e,
        id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      })),
      observations: quote.observations || '',
    });
    setActiveTab('calculator');
  };

  const handleCreateQuoteForClient = (client: Client) => {
    const fresh = createFreshDraft(company);
    setDraft({
      ...fresh,
      clientId: client.id,
      clientName: client.name,
      clientPhone: client.phone,
      clientNeighborhood: client.neighborhood,
      clientAddress: client.address || '',
    });
    setActiveTab('calculator');
  };

  const handleAddExtraToDraft = (tpl: ServiceTemplate) => {
    setDraft((prev) => {
      const baseDraft =
        prev.id && prev.status === 'concluido' ? createFreshDraft(company) : prev;
      const existingIdx = baseDraft.extras.findIndex(
        (item) =>
          item.name.trim().toLowerCase() === tpl.name.trim().toLowerCase() &&
          item.unitPriceCash === tpl.priceCash &&
          item.unitPriceCard === tpl.priceCard
      );

      if (existingIdx >= 0) {
        const nextExtras = baseDraft.extras.map((item, idx) => {
          if (idx !== existingIdx) return item;
          const nextQty = item.quantity + 1;
          return {
            ...item,
            quantity: nextQty,
            totalCash: clampNonNegative(nextQty * item.unitPriceCash),
            totalCard: clampNonNegative(nextQty * item.unitPriceCard),
          };
        });
        return { ...baseDraft, extras: nextExtras };
      }

      const newExtra: QuoteExtra = {
        id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: tpl.name,
        category: tpl.category,
        unit: tpl.unit,
        quantity: 1,
        unitPriceCash: clampNonNegative(tpl.priceCash),
        unitPriceCard: clampNonNegative(tpl.priceCard),
        totalCash: clampNonNegative(tpl.priceCash),
        totalCard: clampNonNegative(tpl.priceCard),
      };
      return {
        ...baseDraft,
        extras: [...baseDraft.extras, newExtra],
      };
    });
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'home', label: 'Início', mobileLabel: 'Início', icon: Home },
    { id: 'calculator', label: 'Novo Orçamento', mobileLabel: 'Pintura', icon: PaintRoller },
    {
      id: 'services',
      label: 'Serviços Extras',
      mobileLabel: 'Extras',
      icon: Wrench,
      count: draft.extras.length > 0 ? draft.extras.length : undefined,
    },
    { id: 'quotes', label: 'Orçamentos', mobileLabel: 'Salvos', icon: FileText, count: quotes.length },
    { id: 'clients', label: 'Clientes', mobileLabel: 'Clientes', icon: Users, count: clients.length },
    { id: 'settings', label: 'Configurações', mobileLabel: 'Ajustes', icon: Settings },
  ];

  const pageTitleMap: Record<ActiveTab, string> = {
    home: 'Início',
    calculator: 'Novo Orçamento de Pintura',
    services: 'Serviços Extras',
    quotes: 'Orçamentos Salvos',
    clients: 'Cadastro de Clientes',
    settings: 'Configurações da Empresa',
  };

  const brandLogoSrc = company.logoDataUrl || BRAND_LOGO_PATH;

  return (
    <div className="min-h-screen bg-canvas bg-blueprint-grid text-slate-100 flex overflow-x-clip print:hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-sidebar/95 backdrop-blur-xs border-r border-line">
        <div className="px-4 py-4 border-b border-line">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="w-full flex items-center justify-center cursor-pointer"
            title="Voltar ao Início"
          >
            <img
              src={brandLogoSrc}
              alt={company.companyName || 'ALE Pinturas'}
              referrerPolicy="no-referrer"
              className="w-full h-20 object-contain"
            />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`btn-custom-tile w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-accent text-accent-fg font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-elevated'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono text-xs ${
                      isActive ? 'text-accent-fg/80' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-line/90 text-xs text-slate-500">
          <div className="font-semibold text-slate-300">{company.companyName || 'ALE Pinturas'}</div>
          <div className="mt-0.5">{company.city || 'Orçamentos Personalizados'}</div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-canvas/85"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-sidebar border-r border-line flex flex-col z-10">
            <div className="px-4 pb-4 pt-4 mobile-top-safe border-b border-line flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('home');
                  setMobileMenuOpen(false);
                }}
                className="cursor-pointer"
                aria-label="Ir para o início"
              >
                <img
                  src={brandLogoSrc}
                  alt={company.companyName || 'ALE Pinturas'}
                  referrerPolicy="no-referrer"
                  className="h-11 w-auto object-contain"
                />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:text-white bg-elevated/80 border border-line"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`btn-custom-tile w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-accent text-accent-fg font-bold shadow-sm'
                        : 'text-slate-300 hover:bg-elevated'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="font-mono text-xs">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Top Bar: Baixado no celular com safe-area para manter menu, logo e temas sempre em evidência */}
        <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-xs border-b border-line/90 px-4 sm:px-8 pt-3 pb-3.5 lg:py-3 mobile-top-safe flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center p-2.5 rounded-xl bg-elevated border border-line-strong text-white hover:bg-elevated-hover cursor-pointer shrink-0 shadow-xs"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="shrink-0 cursor-pointer"
              aria-label="Ir para o início"
            >
              <img
                src={brandLogoSrc}
                alt={company.companyName || 'ALE Pinturas'}
                referrerPolicy="no-referrer"
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </button>
            <span className="hidden sm:inline-block w-px h-6 bg-line-strong shrink-0" aria-hidden="true" />
            <h1 className="hidden sm:inline-block font-display font-bold text-sm text-white truncate border-b-2 border-accent pb-0.5">
              {pageTitleMap[activeTab]}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeSwitcher currentTheme={appTheme} onSelectTheme={setAppTheme} />
            <PWAInstallButton />
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto space-y-5">
          {activeTab !== 'home' && (
            <div className="md:hidden">
              <h1 className="font-display font-bold text-base text-white tracking-tight">
                {pageTitleMap[activeTab]}
              </h1>
            </div>
          )}

          {activeTab === 'home' && (
            <HomeView
              company={company}
              quotesCount={quotes.length}
              clientsCount={clients.length}
              onStartPaintingQuote={() => setActiveTab('calculator')}
              onOpenQuotes={() => setActiveTab('quotes')}
              onOpenClients={() => setActiveTab('clients')}
              onOpenSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'calculator' && (
            <CalculatorView
              draft={draft}
              setDraft={setDraft}
              serviceTemplates={serviceTemplates}
              company={company}
              onSaveQuote={handleSaveQuote}
            />
          )}

          {activeTab === 'services' && (
            <ServicesCatalogView
              templates={serviceTemplates}
              activeExtrasCount={draft.extras.length}
              onAddToQuote={handleAddExtraToDraft}
              onGoToCalculator={() => setActiveTab('calculator')}
              onSaveTemplate={handleSaveTemplateUnified}
              onDeleteTemplate={handleDeleteTemplateUnified}
            />
          )}

          {activeTab === 'quotes' && (
            <QuotesHistoryView
              quotes={quotes}
              company={company}
              onOpenQuote={handleOpenQuote}
              onDuplicateQuote={handleDuplicateQuote}
              onStatusChange={handleStatusChangeUnified}
              onDeleteQuote={handleDeleteQuoteUnified}
              onCreateNew={handleNewQuote}
            />
          )}

          {activeTab === 'clients' && (
            <ClientsView
              clients={clients}
              onSaveClient={handleSaveClientUnified}
              onDeleteClient={handleDeleteClientUnified}
              onCreateQuoteForClient={handleCreateQuoteForClient}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              company={company}
              serviceTemplates={serviceTemplates}
              userEmail={user?.email || null}
              onSaveProfile={handleSaveProfileUnified}
              onSaveTemplate={handleSaveTemplateUnified}
              onDeleteTemplate={handleDeleteTemplateUnified}
              onConnectCloud={handleConnectCloud}
              onDisconnectCloud={handleDisconnectCloud}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-sidebar/95 backdrop-blur-xs border-t border-line grid grid-cols-6 min-h-14 pt-1.5 mobile-bottom-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 pb-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-accent font-bold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[54px]">{item.mobileLabel}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 w-9 h-0.5 bg-accent rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

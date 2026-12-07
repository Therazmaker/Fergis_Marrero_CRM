'use client';

import React, { useState, useEffect } from 'react';
import { dbService } from '@/lib/dbService';
import { ServicePackage } from '@/types/database';
import { INITIAL_SERVICES } from '@/lib/mockData';
import {
  CurrencySettings,
  DEFAULT_CURRENCY_SETTINGS,
  formatUsd,
  getServiceUsd,
  loadCurrencySettings,
  penToUsd,
  saveCurrencySettings,
} from '@/lib/currency';

const CATEGORIES = [
  { label: 'Todos', value: 'all' },
  { label: 'Astrología', value: 'astrologia' },
  { label: 'Tarot', value: 'tarot' },
  { label: 'Otros Servicios', value: 'otros' },
  { label: 'Paquetes', value: 'paquete' },
];

export default function ServiciosPage() {
  const [services, setServices] = useState<ServicePackage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [currency, setCurrency] = useState<CurrencySettings>(DEFAULT_CURRENCY_SETTINGS);
  const [exchangeRateInput, setExchangeRateInput] = useState<string>(String(DEFAULT_CURRENCY_SETTINGS.exchangeRate));
  const [usdFeeInput, setUsdFeeInput] = useState<string>(String(DEFAULT_CURRENCY_SETTINGS.usdFeeBuffer));
  const [showCurrencyConfig, setShowCurrencyConfig] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServicePackage | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServicePackage['category']>('astrologia');
  const [duration, setDuration] = useState<string>('60');
  const [price, setPrice] = useState<string>('150');
  const [priceUsd, setPriceUsd] = useState<string>('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loaded = loadCurrencySettings();
    setCurrency(loaded);
    setExchangeRateInput(String(loaded.exchangeRate));
    setUsdFeeInput(String(loaded.usdFeeBuffer));
    loadServices();
  }, []);

  const updateCurrency = (next: CurrencySettings) => {
    setCurrency(next);
    saveCurrencySettings(next);
  };

  const handleLoadOfficialCatalog = async () => {
    if (isSeeding) return;
    setIsSeeding(true);
    const existingNames = new Set(services.map((s) => s.name.trim().toLowerCase()));
    for (const srv of INITIAL_SERVICES) {
      if (!existingNames.has(srv.name.trim().toLowerCase())) {
        await dbService.createService({
          name: srv.name,
          category: srv.category,
          durationMinutes: srv.durationMinutes,
          price: srv.price,
          description: srv.description,
          sessionsIncluded: srv.sessionsIncluded || 1,
        });
      }
    }
    await loadServices();
    setIsSeeding(false);
  };

  const loadServices = async () => {
    setIsLoading(true);
    const data = await dbService.getServices();
    setServices(data);
    setIsLoading(false);
  };

  const filtered = services.filter((s) => {
    if (filterCategory === 'all') return true;
    return s.category === filterCategory;
  });

  const openNewModal = () => {
    setEditingService(null);
    setName('');
    setCategory('astrologia');
    setDuration('60');
    setPrice('150');
    setPriceUsd('');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (srv: ServicePackage) => {
    setEditingService(srv);
    setName(srv.name);
    setCategory(srv.category);
    setDuration(String(srv.durationMinutes || ''));
    setPrice(String(srv.price ?? ''));
    setPriceUsd(srv.priceUsd && srv.priceUsd > 0 ? String(srv.priceUsd) : '');
    setDescription(srv.description || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSaving) return;
    setIsSaving(true);

    const parsedDuration = Math.max(5, Number(duration) || 60);
    const parsedPrice = Math.max(0, Number(price) || 0);
    const parsedPriceUsd = priceUsd.trim() !== '' && Number(priceUsd) > 0 ? Number(priceUsd) : undefined;

    if (editingService) {
      await dbService.updateService(editingService.id, {
        name: name.trim(),
        category,
        durationMinutes: parsedDuration,
        price: parsedPrice,
        priceUsd: parsedPriceUsd,
        description: description.trim(),
      });
    } else {
      await dbService.createService({
        name: name.trim(),
        category,
        durationMinutes: parsedDuration,
        price: parsedPrice,
        priceUsd: parsedPriceUsd,
        description: description.trim(),
        sessionsIncluded: category === 'paquete' ? 3 : 1,
      });
    }

    await loadServices();
    setIsSaving(false);
    setIsModalOpen(false);
  };

  const handleDelete = async (srv: ServicePackage) => {
    if (!confirm(`¿Eliminar el servicio "${srv.name}"?`)) return;
    await dbService.deleteService(srv.id);
    setServices((prev) => prev.filter((s) => s.id !== s.id));
    await loadServices();
  };

  return (
    <div className="flex flex-col w-full pb-8 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary tracking-tight">
            Servicios &amp; Sesiones
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {services.length} servicios registrados en el tarifario de Fergis Marrero
          </p>
        </div>

        <button
          onClick={openNewModal}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white shadow-sm hover:bg-primary-container active:scale-95 transition-all text-xs font-bold"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>+ Nuevo Servicio</span>
        </button>
      </div>

      {/* Barra de Tipo de Cambio & Comisión USD */}
      <div className="bg-surface-container-lowest rounded-2xl px-4 py-3 border border-surface-container-high/80 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-7 h-7 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[16px]">currency_exchange</span>
            </span>
            <div>
              <span className="font-bold text-on-surface block leading-tight">
                Equivalente en Dólares (USD)
              </span>
              <span className="text-[11px] text-on-surface-variant">
                Tipo de cambio: <strong>S/ {currency.exchangeRate.toFixed(2)}</strong> · Comisión/cambio: <strong>+${currency.usdFeeBuffer} USD</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCurrencyConfig((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary text-[11px] font-bold border border-surface-container-high transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[15px]">tune</span>
            <span>{showCurrencyConfig ? 'Ocultar' : 'Ajustar cambio'}</span>
          </button>
        </div>

        {showCurrencyConfig && (
          <div className="pt-2.5 border-t border-surface-container-high grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                Tipo de cambio (S/ por $1 USD)
              </label>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="3.75"
                value={exchangeRateInput}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                  setExchangeRateInput(cleaned);
                  const val = parseFloat(cleaned);
                  if (Number.isFinite(val) && val > 0) {
                    updateCurrency({ ...currency, exchangeRate: val });
                  }
                }}
                className="w-full bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                Recargo comisión / cambio (+$ USD)
              </label>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="5"
                value={usdFeeInput}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                  setUsdFeeInput(cleaned);
                  const val = cleaned === '' ? 0 : parseFloat(cleaned);
                  if (Number.isFinite(val) && val >= 0) {
                    updateCurrency({ ...currency, usdFeeBuffer: val });
                  }
                }}
                className="w-full bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtros por Categoría */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-gutter-mobile px-gutter-mobile">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setFilterCategory(cat.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
              filterCategory === cat.value
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-surface-container-lowest text-on-surface-variant border-surface-container-high hover:bg-surface-container'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid de Servicios */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center gap-2 text-on-surface-variant">
          <span className="material-symbols-outlined text-3xl animate-spin text-primary">sync</span>
          <span className="text-xs font-medium">Cargando catálogo de tratamientos...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center gap-3 bg-surface-container-lowest rounded-3xl p-8 border border-dashed border-surface-container-high text-center">
          <div className="w-16 h-16 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-3xl">stars</span>
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-primary">No hay servicios registrados</h3>
            <p className="text-xs text-on-surface-variant max-w-sm mt-1">
              Agrega tus servicios de Astrología, Tarot u otras sesiones con sus precios y duración.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            <button
              type="button"
              onClick={handleLoadOfficialCatalog}
              disabled={isSeeding}
              className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-sm hover:bg-primary-container transition-all flex items-center gap-1.5 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              <span>{isSeeding ? 'Cargando tarifario...' : 'Cargar Tarifario Oficial (14 servicios)'}</span>
            </button>
            <button
              type="button"
              onClick={openNewModal}
              className="px-4 py-2.5 rounded-xl bg-surface-container-low text-primary border border-primary/25 text-xs font-bold shadow-xs hover:bg-surface-container transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Registrar Manualmente</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {filtered.map((srv) => (
            <div
              key={srv.id}
              className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs border border-surface-container-high/60 flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      srv.category === 'astrologia' || srv.category === 'podologia'
                        ? 'bg-primary-fixed text-primary'
                        : srv.category === 'tarot' || srv.category === 'masaje'
                        ? 'bg-secondary-fixed text-secondary'
                        : srv.category === 'otros' || srv.category === 'manicura'
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-tertiary-fixed text-on-tertiary-fixed'
                    }`}
                  >
                    {srv.category === 'astrologia' || srv.category === 'podologia'
                      ? 'Astrología'
                      : srv.category === 'tarot' || srv.category === 'masaje'
                      ? 'Tarot'
                      : srv.category === 'otros' || srv.category === 'manicura'
                      ? 'Otros Servicios'
                      : 'Paquete'}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-outline font-semibold">
                      {srv.durationMinutes} min
                    </span>
                    <button
                      onClick={() => openEditModal(srv)}
                      className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-primary-container/20 text-primary transition-colors"
                      title="Editar"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(srv)}
                      className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-error-container/40 text-error transition-colors"
                      title="Eliminar"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>

                <h3 className="font-serif text-lg font-bold text-on-surface mt-2">
                  {srv.name}
                </h3>
                {srv.description && (
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    {srv.description}
                  </p>
                )}
              </div>

              <div className="flex items-end justify-between pt-3 border-t border-surface-container-high gap-2">
                <div>
                  <span className="text-[10px] text-outline uppercase tracking-wider block font-bold">
                    Tarifa Soles
                  </span>
                  <span className="font-serif text-xl font-bold text-primary">
                    S/ {srv.price} PEN
                  </span>
                </div>
                <div className="text-right">
                  {(() => {
                    const { usd, isManual } = getServiceUsd(srv, currency);
                    return (
                      <>
                        <span className="text-[10px] text-outline uppercase tracking-wider block font-bold">
                          Tarifa Dólares {isManual ? '· Manual' : '· Auto'}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-serif text-sm font-bold border border-secondary/20">
                          {formatUsd(usd)}
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar Tratamiento */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 pb-8 sm:pb-5 shadow-2xl border border-surface-container-high space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-primary-container text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">
                    {editingService ? 'edit' : 'stars'}
                  </span>
                </span>
                <h3 className="font-serif text-xl font-bold text-primary">
                  {editingService ? 'Editar Servicio' : 'Nuevo Servicio'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Nombre del Servicio *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Carta Natal / Revolución Solar / Lectura de Tarot"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Categoría *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ServicePackage['category'])}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="astrologia">Astrología</option>
                  <option value="tarot">Tarot</option>
                  <option value="otros">Otros Servicios</option>
                  <option value="paquete">Paquete o Bono</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    Duración (minutos) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    placeholder="60"
                    value={duration}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
                      setDuration(cleaned);
                    }}
                    className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    Precio (S/ PEN) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    placeholder="120"
                    value={price}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                      setPrice(cleaned);
                    }}
                    className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Precio USD manual (opcional — si queda vacío usa el cálculo automático) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-on-surface-variant">
                    Precio en Dólares (USD) — opcional
                  </label>
                  {priceUsd.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setPriceUsd('')}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      Usar cálculo automático
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-bold text-outline">$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={`Auto: ${penToUsd(Number(price) || 0, currency)} (calculado según cambio)`}
                    value={priceUsd}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                      setPriceUsd(cleaned);
                    }}
                    className="w-full pl-7 pr-14 py-3 bg-surface-container-low border border-surface-container-high rounded-xl text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <span className="absolute right-3 text-[11px] font-bold text-outline">USD</span>
                </div>
                <span className="text-[11px] font-semibold text-secondary mt-1 block">
                  {priceUsd.trim() !== '' && Number(priceUsd) > 0
                    ? `Precio manual activo: ${formatUsd(Number(priceUsd))} (manda sobre el tipo de cambio)`
                    : `Cálculo automático: ${formatUsd(penToUsd(Number(price) || 0, currency))} (incl. +$${currency.usdFeeBuffer} cambio/comisión)`}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Descripción del Servicio
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalles de la consulta o sesión..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3.5 rounded-xl bg-primary text-white font-bold text-xs shadow-md hover:bg-primary-container transition-all mt-2 flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <>
                    <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">save</span>
                    <span>{editingService ? 'Guardar Cambios' : 'Guardar Servicio'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

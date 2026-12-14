'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { dbService } from '@/lib/dbService';
import { Appointment, Client } from '@/types/database';
import { formatTime12 } from '@/lib/timeUtils';

export default function EnergeticRecordView({ clientId }: { clientId: string }) {
  const [client, setClient] = useState<Client | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [energeticNotes, setEnergeticNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([dbService.getClients(), dbService.getAppointments()]).then(
      ([allClients, allApts]) => {
        if (!mounted) return;
        const cl = allClients.find((c) => c.id === clientId) || null;
        setClient(cl);
        setEnergeticNotes(cl?.notes || '');
        const clientApts = allApts
          .filter(
            (a) =>
              a.clientId === clientId ||
              (cl && a.clientName.trim().toLowerCase() === cl.name.trim().toLowerCase())
          )
          .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
        setAppointments(clientApts);
        setIsLoading(false);
      }
    );
    return () => {
      mounted = false;
    };
  }, [clientId]);

  const handleSave = async () => {
    if (!client || isSaving) return;
    setIsSaving(true);
    await dbService.updateClient(client.id, { notes: energeticNotes.trim() || '' });
    setClient((prev) => (prev ? { ...prev, notes: energeticNotes.trim() || '' } : prev));
    setIsSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center gap-2 text-on-surface-variant">
        <span className="material-symbols-outlined text-3xl animate-spin text-primary">sync</span>
        <span className="text-xs font-medium">Cargando Ficha Energética...</span>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm font-bold text-primary">Consultante no encontrado</p>
        <Link href="/clientes" className="text-xs font-bold text-secondary hover:underline">
          ← Volver a Clientes
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-12 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2.5">
          <Link
            href={`/pacientes/${client.id}`}
            className="w-9 h-9 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center hover:bg-surface-container transition-colors"
            title="Volver al perfil"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </Link>
          <div>
            <span className="text-[11px] uppercase tracking-widest text-secondary font-bold block">
              Ficha Energética
            </span>
            <h1 className="font-serif text-2xl font-bold text-primary tracking-tight">
              {client.name}
            </h1>
          </div>
        </div>

        <Link
          href={`/pacientes/${client.id}`}
          className="px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-surface-container-high text-xs font-bold text-on-surface hover:bg-surface-container transition-colors flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px] text-secondary">person</span>
          <span>Ver Perfil</span>
        </Link>
      </div>

      {/* Datos Astrológicos / Básicos */}
      <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/80 shadow-xs flex flex-wrap items-center gap-2.5 text-xs">
        {client.phone && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-semibold">
            <span className="material-symbols-outlined text-[14px] text-secondary">phone</span>
            {client.phone}
          </span>
        )}
        {client.country && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-semibold">
            <span className="material-symbols-outlined text-[14px] text-secondary">public</span>
            {client.country}
          </span>
        )}
        {client.zodiacSign && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-bold border border-secondary/20">
            <span className="material-symbols-outlined text-[14px] text-primary">auto_awesome</span>
            {client.zodiacSign}
          </span>
        )}
        {client.birthdate && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed/60 text-primary font-semibold">
            <span className="material-symbols-outlined text-[14px]">cake</span>
            Nac.: {client.birthdate}
            {client.birthTime ? ` · ${client.birthTime}` : ''}
          </span>
        )}
      </div>

      {/* Espacio en blanco: Ficha Energética */}
      <section className="bg-surface-container-lowest p-4 sm:p-6 rounded-2xl border border-surface-container-high/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-primary-fixed text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold text-primary">
                Notas Energéticas de la Consultante
              </h2>
              <p className="text-xs text-on-surface-variant">
                Espacio libre para escribir sobre su energía, carta natal, procesos y lecturas
              </p>
            </div>
          </div>

          {savedNotice && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              ✓ Ficha guardada
            </span>
          )}
        </div>

        <textarea
          rows={11}
          value={energeticNotes}
          onChange={(e) => setEnergeticNotes(e.target.value)}
          placeholder="¿Qué onda con esta consultante? Escribe aquí libremente: su energía general, Sol / Luna / Ascendente, temas que suele consultar, cartas que se repiten, procesos actuales o recordatorios para su próxima sesión..."
          className="w-full bg-surface-container-low/70 border border-surface-container-high rounded-2xl p-4 text-sm font-medium text-on-surface leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary resize-y"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-3 rounded-xl bg-primary text-white text-xs font-bold shadow-md hover:bg-primary-container active:scale-[0.99] transition-all flex items-center gap-2 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[17px]">
              {isSaving ? 'sync' : 'save'}
            </span>
            <span>{isSaving ? 'Guardando...' : 'Guardar Ficha Energética'}</span>
          </button>
        </div>
      </section>

      {/* Historial de Sesiones */}
      <section className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-surface-container-high/80 shadow-xs space-y-3">
        <h2 className="font-serif text-lg font-bold text-primary">
          Historial de Sesiones ({appointments.length})
        </h2>

        {appointments.length === 0 ? (
          <p className="text-xs text-on-surface-variant py-4 text-center bg-surface-container-low rounded-xl border border-dashed border-surface-container-high">
            Aún no hay sesiones registradas para esta consultante.
          </p>
        ) : (
          <div className="space-y-2.5">
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="p-3.5 rounded-xl bg-surface-container-low/70 border border-surface-container-high space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-bold text-sm text-on-surface">{apt.serviceName}</span>
                  <span className="text-xs font-semibold text-outline">
                    {apt.date} · {formatTime12(apt.time)}
                  </span>
                </div>
                {apt.notes && (
                  <p className="text-xs text-on-surface-variant whitespace-pre-wrap leading-relaxed bg-surface-container-lowest p-2.5 rounded-lg border border-surface-container-high/60">
                    {apt.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

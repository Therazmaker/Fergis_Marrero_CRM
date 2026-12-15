'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { dbService } from '@/lib/dbService';
import { Appointment, Expense, PaymentMethod } from '@/types/database';
import { getAptAmountForMethod, getAptPayments, getPaymentOption, isMixedPayment } from '@/lib/payments';
import { exportCashReconciliationExcel } from '@/lib/excelExport';
import { getLocalDateStr, getStartOfWeekLocal, getStartOfMonthLocal, getQuincenaRangeLocal } from '@/lib/dateUtils';
import { formatTime12 } from '@/lib/timeUtils';
import { formatUsd, loadCurrencySettings, penToUsd } from '@/lib/currency';

const EXPENSE_CATEGORIES: { label: string; value: Expense['category']; icon: string }[] = [
  { label: 'Comisión PayPal / Ligo', value: 'comisiones', icon: 'percent' },
  { label: 'Servicios (Internet, Zoom, Apps)', value: 'servicios', icon: 'wifi' },
  { label: 'Materiales (Tarot, Velas, Insumos)', value: 'insumos', icon: 'auto_awesome' },
  { label: 'Espacio / Estudio', value: 'alquiler', icon: 'home' },
  { label: 'Otros Gastos', value: 'otros', icon: 'receipt_long' },
];

const EXTRA_INCOME_CATEGORIES: { label: string; value: Expense['category']; icon: string }[] = [
  { label: 'Sueldo / Trabajo', value: 'ingreso_trabajo', icon: 'work' },
  { label: 'Comisiones / Bonos', value: 'ingreso_comision', icon: 'workspace_premium' },
  { label: 'Otros Ingresos', value: 'ingreso_otros', icon: 'add_card' },
];

const PAYMENT_METHODS: { label: string; value: PaymentMethod; icon: string }[] = [
  { label: 'Yape / Plin', value: 'yape_plin', icon: 'qr_code_2' },
  { label: 'Transferencia', value: 'transferencia', icon: 'account_balance' },
  { label: 'PayPal', value: 'paypal', icon: 'public' },
  { label: 'Ligo', value: 'ligo', icon: 'account_balance_wallet' },
  { label: 'Efectivo', value: 'efectivo', icon: 'payments' },
];

type PeriodFilter = 'hoy' | 'semana' | 'quincena1' | 'quincena2' | 'mes' | 'todos';

function isExtraIncome(e: Expense): boolean {
  return typeof e.category === 'string' && e.category.startsWith('ingreso_');
}

function getDiscipline(apt: Appointment): 'astrologia' | 'tarot' {
  if (apt.discipline === 'tarot' || apt.discipline === 'masaje') return 'tarot';
  if (/tarot|or[aá]culo|cartas|pregunta/i.test(apt.serviceName || '')) return 'tarot';
  return 'astrologia';
}

export default function ContabilidadPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [cashMovements, setCashMovements] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [period, setPeriod] = useState<PeriodFilter>('mes');
  const [selectedDiscipline, setSelectedDiscipline] = useState<'todas' | 'astrologia' | 'tarot'>('todas');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Nuevo Gasto / Comisión o Ingreso Extra
  const [modalMode, setModalMode] = useState<'expense' | 'income' | null>(null);
  const [movDesc, setMovDesc] = useState('');
  const [movAmount, setMovAmount] = useState('');
  const [movCategory, setMovCategory] = useState<Expense['category']>('comisiones');
  const [movPaymentMethod, setMovPaymentMethod] = useState<PaymentMethod>('paypal');
  const [movDate, setMovDate] = useState(getLocalDateStr());
  const [movNotes, setMovNotes] = useState('');
  const [isSavingMov, setIsSavingMov] = useState(false);

  const currency = useMemo(() => loadCurrencySettings(), []);

  useEffect(() => {
    let mounted = true;
    Promise.all([dbService.getAppointments(), dbService.getExpenses()]).then(([apts, exps]) => {
      if (mounted) {
        setAppointments(apts);
        setCashMovements(exps);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const weekStartStr = getStartOfWeekLocal(now);
  const monthStartStr = getStartOfMonthLocal(now);
  const q1 = getQuincenaRangeLocal(new Date(now.getFullYear(), now.getMonth(), 1));
  const q2 = getQuincenaRangeLocal(new Date(now.getFullYear(), now.getMonth(), 16));

  const inPeriod = (dateStr?: string): boolean => {
    if (period === 'todos') return true;
    if (!dateStr) return false;
    if (period === 'hoy') return dateStr === todayStr;
    if (period === 'semana') return dateStr >= weekStartStr && dateStr <= todayStr;
    if (period === 'quincena1') return dateStr >= q1.start && dateStr <= q1.end;
    if (period === 'quincena2') return dateStr >= q2.start && dateStr <= q2.end;
    if (period === 'mes') return dateStr >= monthStartStr;
    return true;
  };

  const periodLabelMap: Record<PeriodFilter, { label: string; range: string }> = {
    hoy: { label: 'Hoy', range: todayStr },
    semana: { label: 'Esta Semana', range: `${weekStartStr} a ${todayStr}` },
    quincena1: { label: '1ª Quincena', range: `${q1.start} a ${q1.end}` },
    quincena2: { label: '2ª Quincena', range: `${q2.start} a ${q2.end}` },
    mes: { label: 'Este Mes', range: `Desde ${monthStartStr}` },
    todos: { label: 'Todo el Historial', range: 'Histórico completo' },
  };

  // Consultas cobradas (completadas) o con adelanto dentro del período
  const paidApts = useMemo(() => {
    return appointments
      .filter((a) => {
        if (a.status === 'cancelado') return false;
        const isCompleted = a.status === 'completado';
        const hasDeposit = Number(a.depositAmount) > 0;
        if (!isCompleted && !hasDeposit) return false;
        const refDate = isCompleted ? a.date : a.depositDate || a.date;
        return inPeriod(refDate);
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [appointments, period]);

  // Separar ingresos extra (trabajo/otros) vs gastos reales
  const periodExtraIncomes = useMemo(() => {
    return cashMovements
      .filter((e) => isExtraIncome(e) && inPeriod(e.date))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [cashMovements, period]);

  const periodExpenses = useMemo(() => {
    return cashMovements
      .filter((e) => !isExtraIncome(e) && inPeriod(e.date))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [cashMovements, period]);

  // Monto efectivamente recibido por una consulta
  const getCollectedAmount = (apt: Appointment): number => {
    if (apt.status === 'completado') {
      return (Number(apt.price) || 0) + (Number(apt.tipAmount) || 0);
    }
    return Number(apt.depositAmount) || 0;
  };

  // KPIs principales
  const consultationsIncome = paidApts.reduce((sum, a) => sum + getCollectedAmount(a), 0);
  const extraIncomeTotal = periodExtraIncomes.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalIncome = consultationsIncome + extraIncomeTotal;

  const totalCommissions = periodExpenses
    .filter((e) => e.category === 'comisiones')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const otherExpenses = periodExpenses
    .filter((e) => e.category !== 'comisiones')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalExpenses = totalCommissions + otherExpenses;
  const netProfit = totalIncome - totalExpenses;

  // Desglose por método de pago (incluye consultas + ingresos extra - egresos)
  const paymentBreakdown = PAYMENT_METHODS.map((pm) => {
    let income = 0;
    let incomeCount = 0;
    paidApts.forEach((apt) => {
      const amt = getAptAmountForMethod(apt, pm.value);
      if (amt > 0) {
        income += amt;
        incomeCount += 1;
      }
    });
    periodExtraIncomes.forEach((inc) => {
      if (inc.paymentMethod === pm.value) {
        income += Number(inc.amount) || 0;
        incomeCount += 1;
      }
    });
    const expense = periodExpenses
      .filter((e) => e.paymentMethod === pm.value)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return {
      ...pm,
      income,
      incomeCount,
      expense,
      net: income - expense,
    };
  });

  // Desglose por fuente: Astrología vs Tarot vs Trabajo / Otros Ingresos
  const astroApts = paidApts.filter((a) => getDiscipline(a) === 'astrologia');
  const tarotApts = paidApts.filter((a) => getDiscipline(a) === 'tarot');
  const astroIncome = astroApts.reduce((s, a) => s + getCollectedAmount(a), 0);
  const tarotIncome = tarotApts.reduce((s, a) => s + getCollectedAmount(a), 0);
  const astroClients = new Set(astroApts.map((a) => a.clientName.trim().toLowerCase())).size;
  const tarotClients = new Set(tarotApts.map((a) => a.clientName.trim().toLowerCase())).size;

  // Lista filtrada de cobros
  const visibleApts = paidApts.filter((a) => {
    if (selectedDiscipline !== 'todas' && getDiscipline(a) !== selectedDiscipline) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        a.clientName.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openModal = (mode: 'expense' | 'income', presetCategory?: Expense['category']) => {
    setModalMode(mode);
    if (mode === 'income') {
      setMovCategory(presetCategory || 'ingreso_trabajo');
      setMovPaymentMethod('transferencia');
    } else {
      const cat = presetCategory || 'comisiones';
      setMovCategory(cat);
      setMovPaymentMethod(cat === 'comisiones' ? 'paypal' : 'yape_plin');
    }
    setMovDesc('');
    setMovAmount('');
    setMovDate(getLocalDateStr());
    setMovNotes('');
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(movAmount) || 0;
    if (!movDesc.trim() || amountNum <= 0 || isSavingMov) return;
    setIsSavingMov(true);
    const created = await dbService.createExpense({
      description: movDesc.trim(),
      amount: amountNum,
      category: movCategory,
      date: movDate || getLocalDateStr(),
      paymentMethod: movPaymentMethod,
      notes: movNotes.trim() || undefined,
    });
    setCashMovements((prev) => [created, ...prev]);
    setIsSavingMov(false);
    setModalMode(null);
  };

  const handleDeleteMovement = async (item: Expense) => {
    if (!confirm(`¿Eliminar "${item.description}" (S/ ${Number(item.amount).toFixed(2)})?`)) return;
    await dbService.deleteExpense(item.id);
    setCashMovements((prev) => prev.filter((e) => e.id !== item.id));
  };

  const handleExportExcel = () => {
    exportCashReconciliationExcel({
      periodLabel: periodLabelMap[period].label,
      dateRangeLabel: periodLabelMap[period].range,
      openingCash: 0,
      countedPhysicalCash: null,
      cashierName: 'Fergis Marrero',
      closingNotes:
        extraIncomeTotal > 0
          ? `Incluye S/ ${extraIncomeTotal.toFixed(2)} en ingresos externos (trabajo / otros).`
          : '',
      appointments: paidApts,
      expenses: periodExpenses,
    });
  };

  return (
    <div className="flex flex-col w-full pb-12 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-primary-fixed text-primary border border-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold text-primary tracking-tight">
              Caja &amp; Contabilidad
            </h1>
            <p className="text-xs text-on-surface-variant">
              Consultas, ingresos de trabajo/extras, comisiones y balance neto · Fergis Marrero
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openModal('income', 'ingreso_trabajo')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 active:scale-95 text-xs font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[17px]">add_circle</span>
            <span>+ Agregar Ingreso</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('expense', 'comisiones')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white shadow-sm hover:bg-primary-container active:scale-95 text-xs font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[17px]">remove_circle</span>
            <span>+ Comisión / Gasto</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest text-primary border border-primary/25 shadow-xs hover:bg-surface-container text-xs font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[17px]">download</span>
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Selector de Período */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'hoy', label: 'Hoy' },
            { id: 'semana', label: 'Esta Semana' },
            { id: 'quincena1', label: '1ª Quincena' },
            { id: 'quincena2', label: '2ª Quincena' },
            { id: 'mes', label: 'Este Mes' },
            { id: 'todos', label: 'Todo' },
          ] as { id: PeriodFilter; label: string }[]
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
              period === p.id
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-surface-container-lowest text-on-surface-variant border-surface-container-high hover:bg-surface-container'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* 4 KPIs Principales */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant">Ingresos Totales</span>
            <span className="material-symbols-outlined text-[18px] text-emerald-700">trending_up</span>
          </div>
          <p className="font-serif text-2xl font-bold text-primary">S/ {totalIncome.toFixed(2)}</p>
          <p className="text-[11px] text-outline font-medium">
            {extraIncomeTotal > 0
              ? `S/ ${consultationsIncome.toFixed(0)} consultas · S/ ${extraIncomeTotal.toFixed(0)} extras`
              : `${paidApts.length} consulta${paidApts.length !== 1 ? 's' : ''} · ≈ ${formatUsd(penToUsd(totalIncome, currency))}`}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-secondary-fixed/50 border border-secondary/25 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-secondary-fixed">Comisiones PayPal / Ligo</span>
            <span className="material-symbols-outlined text-[18px] text-secondary">percent</span>
          </div>
          <p className="font-serif text-2xl font-bold text-error">- S/ {totalCommissions.toFixed(2)}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">
            {periodExpenses.filter((e) => e.category === 'comisiones').length} registro
            {periodExpenses.filter((e) => e.category === 'comisiones').length !== 1 ? 's' : ''} de comisión
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant">Otros Gastos</span>
            <span className="material-symbols-outlined text-[18px] text-error">receipt_long</span>
          </div>
          <p className="font-serif text-2xl font-bold text-on-surface">- S/ {otherExpenses.toFixed(2)}</p>
          <p className="text-[11px] text-outline font-medium">
            {periodExpenses.filter((e) => e.category !== 'comisiones').length} egreso
            {periodExpenses.filter((e) => e.category !== 'comisiones').length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-primary text-white shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-primary-fixed">Balance Neto Real</span>
            <span className="material-symbols-outlined text-[18px] text-secondary-fixed">savings</span>
          </div>
          <p className="font-serif text-2xl font-bold text-white">S/ {netProfit.toFixed(2)}</p>
          <p className="text-[11px] text-primary-fixed/90 font-medium">
            Después de comisiones y gastos
          </p>
        </div>
      </section>

      {/* Desglose por Método de Pago */}
      <section className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-surface-container-high/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-primary">Caja por Medio de Pago</h2>
            <p className="text-xs text-on-surface-variant">
              Control separado de Yape / Plin, Transferencia, PayPal, Ligo y Efectivo
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {paymentBreakdown.map((pm) => (
            <div
              key={pm.value}
              className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high flex flex-col justify-between space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">
                    {pm.icon}
                  </span>
                  {pm.label}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant">
                  {pm.incomeCount}
                </span>
              </div>

              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between text-on-surface-variant">
                  <span>(+) Ingresos:</span>
                  <span className="font-bold text-emerald-700">S/ {pm.income.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>(-) Comis./Gastos:</span>
                  <span className="font-bold text-error">- S/ {pm.expense.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-1.5 border-t border-surface-container-high flex items-center justify-between">
                <span className="text-[11px] font-bold text-on-surface">Neto:</span>
                <span className="font-serif text-base font-bold text-primary">
                  S/ {pm.net.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Resumen por Fuente: Astrología vs Tarot vs Trabajo / Otros Ingresos */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/80 shadow-xs flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary">
              <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
              Astrología
            </span>
            <p className="font-serif text-2xl font-bold text-primary pt-1">S/ {astroIncome.toFixed(2)}</p>
            <p className="text-xs text-on-surface-variant">
              {astroApts.length} consulta{astroApts.length !== 1 ? 's' : ''} · {astroClients} cliente{astroClients !== 1 ? 's' : ''}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface-container-low text-secondary border border-surface-container-high">
            {totalIncome > 0 ? Math.round((astroIncome / totalIncome) * 100) : 0}%
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/80 shadow-xs flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">
              <span className="material-symbols-outlined text-[14px]">style</span>
              Tarot
            </span>
            <p className="font-serif text-2xl font-bold text-secondary pt-1">S/ {tarotIncome.toFixed(2)}</p>
            <p className="text-xs text-on-surface-variant">
              {tarotApts.length} consulta{tarotApts.length !== 1 ? 's' : ''} · {tarotClients} cliente{tarotClients !== 1 ? 's' : ''}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface-container-low text-secondary border border-surface-container-high">
            {totalIncome > 0 ? Math.round((tarotIncome / totalIncome) * 100) : 0}%
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-emerald-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              <span className="material-symbols-outlined text-[14px]">work</span>
              Trabajo &amp; Otros
            </span>
            <p className="font-serif text-2xl font-bold text-emerald-700 pt-1">S/ {extraIncomeTotal.toFixed(2)}</p>
            <p className="text-xs text-on-surface-variant">
              {periodExtraIncomes.length} ingreso{periodExtraIncomes.length !== 1 ? 's' : ''} registrado{periodExtraIncomes.length !== 1 ? 's' : ''}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {totalIncome > 0 ? Math.round((extraIncomeTotal / totalIncome) * 100) : 0}%
          </span>
        </div>
      </section>

      {/* Ingresos Externos (Trabajo y Otros) */}
      <section className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-emerald-200/70 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-serif text-lg font-bold text-emerald-800 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-emerald-700 text-[20px]">work</span>
              <span>Otros Ingresos: Trabajo &amp; Extras ({periodExtraIncomes.length})</span>
            </h2>
            <p className="text-xs text-on-surface-variant">
              Registra aquí tu sueldo, comisiones del trabajo o cualquier ingreso fuera de Astrología &amp; Tarot
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('income', 'ingreso_trabajo')}
            className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold hover:bg-emerald-200 transition-all"
          >
            + Agregar ingreso
          </button>
        </div>

        {periodExtraIncomes.length === 0 ? (
          <div className="py-6 text-center text-xs text-on-surface-variant bg-emerald-50/40 rounded-xl border border-dashed border-emerald-200">
            No hay ingresos externos registrados en este período. Pulsa{' '}
            <strong>+ Agregar Ingreso</strong> para apuntar tu sueldo u otros cobros.
          </div>
        ) : (
          <div className="space-y-2">
            {periodExtraIncomes.map((inc) => {
              const cat = EXTRA_INCOME_CATEGORIES.find((c) => c.value === inc.category);
              const pm = getPaymentOption(inc.paymentMethod);
              return (
                <div
                  key={inc.id}
                  className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                        {cat?.label || 'Ingreso Extra'}
                      </span>
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${pm.badgeClass}`}>
                        {pm.shortLabel}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-on-surface truncate">{inc.description}</p>
                    <p className="text-[11px] text-outline">
                      {inc.date}
                      {inc.notes ? ` · ${inc.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-serif font-bold text-base text-emerald-700">
                      + S/ {Number(inc.amount).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteMovement(inc)}
                      title="Eliminar"
                      className="w-8 h-8 rounded-full hover:bg-error-container/40 text-error flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[17px]">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Detalle de Cobros de Consultas del Período */}
      <section className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-surface-container-high/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-bold text-primary">
              Consultas Cobradas ({visibleApts.length})
            </h2>
            <p className="text-xs text-on-surface-variant">
              Detalle de pagos recibidos en {periodLabelMap[period].label.toLowerCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-surface-container-high p-0.5 rounded-xl text-xs font-bold">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'astrologia', label: 'Astrología' },
                  { id: 'tarot', label: 'Tarot' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDiscipline(d.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    selectedDiscipline === d.id
                      ? 'bg-surface-container-lowest text-primary shadow-2xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Buscar cliente o servicio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface-container-low border border-surface-container-high text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-on-surface-variant">Cargando movimientos...</div>
        ) : visibleApts.length === 0 ? (
          <div className="py-8 text-center text-xs text-on-surface-variant bg-surface-container-low rounded-xl border border-dashed border-surface-container-high">
            Aún no hay consultas cobradas en este período.
          </div>
        ) : (
          <div className="space-y-2">
            {visibleApts.map((apt) => {
              const disc = getDiscipline(apt);
              const collected = getCollectedAmount(apt);
              const splits = getAptPayments(apt);
              const mixed = isMixedPayment(apt);
              return (
                <div
                  key={apt.id}
                  className="p-3 rounded-xl bg-surface-container-low/70 border border-surface-container-high flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          disc === 'astrologia'
                            ? 'bg-primary-fixed text-primary'
                            : 'bg-secondary-fixed text-on-secondary-fixed'
                        }`}
                      >
                        {disc === 'astrologia' ? 'Astrología' : 'Tarot'}
                      </span>
                      <span className="font-bold text-sm text-on-surface truncate">
                        {apt.clientName}
                      </span>
                      {apt.status !== 'completado' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          Adelanto
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {apt.serviceName} · {apt.date} · {formatTime12(apt.time)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {mixed && (
                        <span className="material-symbols-outlined text-[14px] text-secondary" title="Pago mixto">
                          call_split
                        </span>
                      )}
                      {splits.map((s, idx) => {
                        const opt = getPaymentOption(s.method);
                        return (
                          <span
                            key={`${s.method}-${idx}`}
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${opt.badgeClass}`}
                          >
                            <span className="material-symbols-outlined text-[12px]">{opt.icon}</span>
                            {opt.shortLabel}
                            {mixed ? ` S/ ${s.amount.toFixed(0)}` : ''}
                          </span>
                        );
                      })}
                      {apt.commissionFee && apt.commissionFee > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-error-container/50 text-error">
                          Comisión: -S/ {Number(apt.commissionFee).toFixed(2)}
                        </span>
                      )}
                    </div>

                    <span className="font-serif font-bold text-base text-primary min-w-[78px] text-right">
                      S/ {collected.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Registro de Comisiones PayPal / Ligo y Egresos */}
      <section className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-surface-container-high/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-serif text-lg font-bold text-primary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-error text-[20px]">receipt_long</span>
              <span>Comisiones PayPal / Ligo &amp; Gastos ({periodExpenses.length})</span>
            </h2>
            <p className="text-xs text-on-surface-variant">
              Apunta aquí cada comisión que descuente PayPal o Ligo y cualquier otro gasto
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('expense', 'comisiones')}
            className="px-3 py-1.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed border border-secondary/30 text-xs font-bold hover:brightness-95 transition-all"
          >
            + Apuntar comisión
          </button>
        </div>

        {periodExpenses.length === 0 ? (
          <div className="py-8 text-center text-xs text-on-surface-variant bg-surface-container-low rounded-xl border border-dashed border-surface-container-high space-y-1">
            <span className="material-symbols-outlined text-3xl text-outline">check_circle</span>
            <p>
              No hay comisiones ni gastos registrados en este período. Pulsa{' '}
              <strong>+ Comisión / Gasto</strong> para apuntar una comisión de PayPal o Ligo.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {periodExpenses.map((exp) => {
              const cat = EXPENSE_CATEGORIES.find((c) => c.value === exp.category);
              const pm = getPaymentOption(exp.paymentMethod);
              const isCommission = exp.category === 'comisiones';
              return (
                <div
                  key={exp.id}
                  className="p-3 rounded-xl bg-surface-container-low/70 border border-surface-container-high flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isCommission
                            ? 'bg-secondary-fixed text-on-secondary-fixed border border-secondary/30'
                            : 'bg-surface-container-high text-on-surface-variant'
                        }`}
                      >
                        {cat?.label || exp.category}
                      </span>
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${pm.badgeClass}`}>
                        {pm.shortLabel}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-on-surface truncate">{exp.description}</p>
                    <p className="text-[11px] text-outline">
                      {exp.date}
                      {exp.notes ? ` · ${exp.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-serif font-bold text-base text-error">
                      - S/ {Number(exp.amount).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteMovement(exp)}
                      title="Eliminar"
                      className="w-8 h-8 rounded-full hover:bg-error-container/40 text-error flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[17px]">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Registrar Ingreso Extra o Comisión / Gasto */}
      {modalMode && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 pb-8 sm:pb-5 shadow-2xl border border-surface-container-high space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <div className="flex items-center gap-2">
                <span
                  className={`w-8 h-8 rounded-full text-white flex items-center justify-center ${
                    modalMode === 'income' ? 'bg-emerald-700' : 'bg-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {modalMode === 'income' ? 'add_card' : 'percent'}
                  </span>
                </span>
                <h3
                  className={`font-serif text-xl font-bold ${
                    modalMode === 'income' ? 'text-emerald-800' : 'text-primary'
                  }`}
                >
                  {modalMode === 'income' ? 'Agregar Ingreso Extra' : 'Registrar Comisión o Gasto'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveMovement} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Categoría *
                </label>
                <select
                  value={movCategory}
                  onChange={(e) => {
                    const val = e.target.value as Expense['category'];
                    setMovCategory(val);
                    if (val === 'comisiones') setMovPaymentMethod('paypal');
                  }}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {(modalMode === 'income' ? EXTRA_INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Descripción *
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    modalMode === 'income'
                      ? 'Ej. Pago quincenal trabajo / Bono / Ingreso extra'
                      : movCategory === 'comisiones'
                      ? 'Ej. Comisión PayPal / Retiro Ligo'
                      : 'Ej. Suscripción Zoom / Velas / Internet'
                  }
                  value={movDesc}
                  onChange={(e) => setMovDesc(e.target.value)}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    Monto (S/) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    placeholder={modalMode === 'income' ? 'Ej. 1200' : 'Ej. 18.50'}
                    value={movAmount}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '');
                      setMovAmount(cleaned);
                    }}
                    className={`w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary ${
                      modalMode === 'income' ? 'text-emerald-800' : 'text-primary'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    Fecha *
                  </label>
                  <input
                    type="date"
                    required
                    value={movDate}
                    onChange={(e) => setMovDate(e.target.value)}
                    className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {modalMode === 'income' ? 'Dónde lo recibiste *' : 'Medio de Pago / Plataforma *'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => setMovPaymentMethod(pm.value)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                        movPaymentMethod === pm.value
                          ? modalMode === 'income'
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-primary text-white border-primary shadow-xs'
                          : 'bg-surface-container-low text-on-surface-variant border-surface-container-high hover:border-primary/40'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">{pm.icon}</span>
                      <span>{pm.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  Notas (opcional)
                </label>
                <input
                  type="text"
                  placeholder={
                    modalMode === 'income'
                      ? 'Ej. Pago de quincena / Depósito BCP'
                      : 'Ej. Retiro de $100 USD a cuenta soles'
                  }
                  value={movNotes}
                  onChange={(e) => setMovNotes(e.target.value)}
                  className="w-full bg-surface-container-low border border-surface-container-high rounded-xl p-3 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingMov}
                className={`w-full py-3.5 rounded-xl text-white font-bold text-xs shadow-md transition-all mt-2 flex items-center justify-center gap-2 disabled:opacity-60 ${
                  modalMode === 'income'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-primary hover:bg-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isSavingMov ? 'sync' : 'save'}
                </span>
                <span>
                  {isSavingMov
                    ? 'Guardando...'
                    : modalMode === 'income'
                    ? 'Guardar Ingreso en Caja'
                    : 'Guardar en Caja'}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

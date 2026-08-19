'use client';

import { useState, useEffect } from 'react';
import { Button, Input } from '@/components/ui';
import { Plus, Trash2 } from 'lucide-react';

interface FinanceEntry {
  id: string;
  month: number;
  year: number;
  type: string;
  category: string;
  description: string;
  amount: number;
  createdAt: string;
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const CATEGORIES = ['Mensalidades', 'Aluguel', 'Material', 'Eventos', 'Manutenção', 'Outros'];

export default function AdminFinancasPage() {
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    month: String(new Date().getMonth() + 1),
    year: String(new Date().getFullYear()),
    type: 'EXPENSE',
    category: 'Aluguel',
    description: '',
    amount: '',
  });
  const [error, setError] = useState('');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  const loadEntries = async () => {
    try {
      const res = await fetch(`/api/finances?year=${filterYear}`);
      const data = await res.json();
      setEntries(data.finances || []);
    } catch {}
    setIsLoading(false);
  };

  useEffect(() => { loadEntries(); }, [filterYear]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/finances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setForm({ ...form, description: '', amount: '' });
      setShowForm(false);
      loadEntries();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este lançamento?')) return;
    await fetch(`/api/finances?id=${id}`, { method: 'DELETE' });
    loadEntries();
  };

  // Calculate totals
  const income = entries.filter(e => e.type === 'INCOME').reduce((s, e) => s + e.amount, 0);
  const expenses = entries.filter(e => e.type === 'EXPENSE').reduce((s, e) => s + e.amount, 0);
  const balance = income - expenses;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Finanças do Clube</h1>
          <p className="mt-1 text-sm text-polar-400">Cadastre receitas e despesas para transparência dos membros</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} leftIcon={<Plus size={16} />}>
          {showForm ? 'Cancelar' : 'Novo Lançamento'}
        </Button>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400">R$ {income.toFixed(2)}</p>
          <p className="text-xs text-polar-400">Receitas</p>
        </div>
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-4 text-center">
          <p className="text-2xl font-bold text-red-400">R$ {expenses.toFixed(2)}</p>
          <p className="text-xs text-polar-400">Despesas</p>
        </div>
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-4 text-center">
          <p className={`text-2xl font-bold ${balance >= 0 ? 'text-cyan-400' : 'text-red-400'}`}>R$ {balance.toFixed(2)}</p>
          <p className="text-xs text-polar-400">Saldo</p>
        </div>
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-4 text-center">
          <select value={filterYear} onChange={(e) => setFilterYear(parseInt(e.target.value))} className="w-full rounded bg-navy-900 border border-navy-700 px-2 py-1 text-sm text-white text-center">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <p className="mt-1 text-xs text-polar-400">Ano</p>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-navy-800 bg-navy-900/50 p-5 space-y-4">
          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</div>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-polar-300">Tipo *</label>
              <select value={form.type} onChange={(e) => setForm({...form, type: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white">
                <option value="INCOME">Receita</option>
                <option value="EXPENSE">Despesa</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-polar-300">Categoria *</label>
              <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-polar-300">Mês *</label>
              <select value={form.month} onChange={(e) => setForm({...form, month: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white">
                {MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
              </select>
            </div>
            <Input id="f-amount" type="number" label="Valor (R$) *" placeholder="150.00" value={form.amount} onChange={(e) => setForm({...form, amount: e.target.value})} required />
          </div>

          <Input id="f-desc" label="Descrição *" placeholder="Ex: Aluguel do espaço - Agosto" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} required />

          <Button type="submit">Salvar Lançamento</Button>
        </form>
      )}

      {/* Entries list */}
      {isLoading ? (
        <p className="text-polar-400">Carregando...</p>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-12 text-center text-polar-400">
          Nenhum lançamento para {filterYear}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Mês</th>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Tipo</th>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Categoria</th>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Descrição</th>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400 text-right">Valor</th>
                <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {entries.map((entry) => (
                <tr key={entry.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-2.5 text-sm text-polar-300">{MONTHS[entry.month - 1]}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${entry.type === 'INCOME' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {entry.type === 'INCOME' ? 'Receita' : 'Despesa'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-sm text-polar-300">{entry.category}</td>
                  <td className="px-4 py-2.5 text-sm text-white">{entry.description}</td>
                  <td className={`px-4 py-2.5 text-sm text-right font-medium ${entry.type === 'INCOME' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {entry.type === 'INCOME' ? '+' : '-'} R$ {entry.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => handleDelete(entry.id)} className="rounded-lg p-1.5 text-polar-400 hover:text-red-400">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

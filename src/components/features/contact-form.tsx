'use client';

import { useState } from 'react';
import { Button, Input, Textarea, Select } from '@/components/ui';
import { Send, CheckCircle } from 'lucide-react';
import { CONTACT_TYPES } from '@/lib/constants';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, type, message }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao enviar mensagem');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center">
        <CheckCircle className="mx-auto h-12 w-12 text-emerald-400" />
        <h3 className="mt-4 text-xl font-semibold text-white">Mensagem enviada!</h3>
        <p className="mt-2 text-polar-400">
          Obrigado pelo contato. A diretoria receberá sua mensagem e retornará em breve.
        </p>
      </div>
    );
  }

  const typeOptions = CONTACT_TYPES.map((t) => ({
    value: t.value.toUpperCase(),
    label: t.label,
  }));

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="contact-name"
          label="Nome *"
          placeholder="Seu nome completo"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          id="contact-email"
          type="email"
          label="Email *"
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <Select
        id="contact-type"
        label="Assunto *"
        options={typeOptions}
        placeholder="Selecione o motivo do contato"
        value={type}
        onChange={(e) => setType(e.target.value)}
        required
      />

      <Textarea
        id="contact-message"
        label="Mensagem *"
        placeholder="Escreva sua mensagem aqui..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
        className="min-h-[120px]"
      />

      <Button
        type="submit"
        size="lg"
        isLoading={isLoading}
        leftIcon={!isLoading ? <Send size={16} /> : undefined}
      >
        Enviar Mensagem
      </Button>
    </form>
  );
}

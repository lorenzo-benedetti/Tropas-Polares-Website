'use client';

import { useState, useEffect } from 'react';
import { Button, Input } from '@/components/ui';
import { CheckCircle, Send, Upload } from 'lucide-react';

interface EventRsvpFormProps {
  eventId: string;
  isFull: boolean;
  isPaid?: boolean;
  price?: number | null;
}

export function EventRsvpForm({ eventId, isFull, isPaid = false, price }: EventRsvpFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill if member is logged in
  useEffect(() => {
    const info = localStorage.getItem('member_info');
    if (info) {
      try {
        const member = JSON.parse(info);
        setName(member.name || '');
        setEmail(member.email || '');
      } catch {}
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (isPaid && !paymentProofUrl) {
      setError('Para eventos pagos, envie o comprovante de pagamento');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          paymentProofUrl: paymentProofUrl || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao realizar inscrição');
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
      <div className="text-center py-4">
        <CheckCircle className="mx-auto h-12 w-12 text-emerald-400" />
        <h3 className="mt-3 text-lg font-semibold text-white">
          {isPaid ? 'Inscrição enviada!' : 'Inscrição confirmada!'}
        </h3>
        <p className="mt-2 text-sm text-polar-400">
          {isPaid
            ? 'Sua inscrição será confirmada após verificação do comprovante.'
            : 'Você receberá informações pelo email cadastrado.'}
        </p>
      </div>
    );
  }

  if (isFull) {
    return (
      <div className="text-center py-4">
        <p className="text-lg font-medium text-polar-300">Evento lotado!</p>
        <p className="mt-2 text-sm text-polar-500">
          Não há mais vagas disponíveis para este evento.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3 className="mb-2 text-lg font-semibold text-white">Inscrever-se</h3>

      {isPaid && price && (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
          <p className="text-sm text-amber-300">
            💰 Evento pago: <strong>R$ {price.toFixed(2)}</strong>
          </p>
          <p className="text-xs text-amber-400/80 mt-1">
            Envie o comprovante de pagamento abaixo
          </p>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <Input
          id="rsvp-name"
          placeholder="Seu nome completo *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          id="rsvp-email"
          type="email"
          placeholder="Seu email *"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          id="rsvp-phone"
          type="tel"
          placeholder="WhatsApp (opcional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        {isPaid && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-polar-200">
              Comprovante de Pagamento *
            </label>
            <Input
              id="rsvp-payment"
              placeholder="Cole a URL da imagem do comprovante"
              value={paymentProofUrl}
              onChange={(e) => setPaymentProofUrl(e.target.value)}
              required={isPaid}
            />
            <p className="mt-1 text-xs text-polar-500">
              Envie a imagem do comprovante via link (ex: imgur, Google Drive público)
            </p>
          </div>
        )}
      </div>

      <Button
        type="submit"
        className="mt-4 w-full"
        isLoading={isLoading}
        leftIcon={!isLoading ? <Send size={16} /> : undefined}
      >
        {isPaid ? 'Enviar Inscrição + Comprovante' : 'Confirmar Presença'}
      </Button>

      <p className="mt-3 text-center text-xs text-polar-600">
        {isPaid
          ? 'A inscrição será confirmada após análise do comprovante pela diretoria'
          : 'Seus dados são usados apenas para confirmação do evento'}
      </p>
    </form>
  );
}

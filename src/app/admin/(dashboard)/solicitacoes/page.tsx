'use client';

import { useState, useEffect } from 'react';
import { Button, Badge, Input, Textarea } from '@/components/ui';
import { Check, X, Camera, Calendar, RefreshCw, History, Clock } from 'lucide-react';

interface MemberPhoto {
  id: string;
  url: string;
  title: string | null;
  description: string | null;
  status: string;
  createdAt: string;
  member: { id: string; name: string; email: string };
}

interface EventRequest {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  member: { id: string; name: string; email: string };
}

export default function SolicitacoesPage() {
  const [photos, setPhotos] = useState<MemberPhoto[]>([]);
  const [eventRequests, setEventRequests] = useState<EventRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'photos' | 'events'>('events');
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'ALL'>('PENDING');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRequest | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<MemberPhoto | null>(null);
  const [photoForm, setPhotoForm] = useState({ title: '', category: 'miniaturas' });
  const [eventForm, setEventForm] = useState({ title: '', description: '', date: '', time: '', location: 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR' });

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      const statusParam = statusFilter === 'ALL' ? '' : `?status=${statusFilter}`;
      const res = await fetch(`/api/admin/requests${statusParam}`);
      const data = await res.json();
      setPhotos(data.photos || []);
      setEventRequests(data.eventRequests || []);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [statusFilter]);

  const handlePhotoAction = async (id: string, action: 'approve' | 'reject', photoTitle?: string, photoCategory?: string) => {
    setActionLoading(id);
    try {
      const res = await fetch('/api/admin/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type: 'photo', action, photoTitle, photoCategory }),
      });
      if (res.ok) {
        setEditingPhoto(null);
        loadRequests();
      }
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const openPhotoApproval = (photo: MemberPhoto) => {
    setEditingPhoto(photo);
    setPhotoForm({ title: photo.title || '', category: 'miniaturas' });
  };

  const openEventApproval = (req: EventRequest) => {
    setEditingEvent(req);
    setEventForm({
      title: req.title,
      description: req.description,
      date: req.date,
      time: req.time || '14:30',
      location: 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR',
    });
  };

  const handleEventApprove = async () => {
    if (!editingEvent) return;
    setActionLoading(editingEvent.id);
    try {
      // First approve the request (which creates the event with the form data)
      const res = await fetch('/api/admin/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingEvent.id,
          type: 'event',
          action: 'approve',
          eventData: eventForm,
        }),
      });
      if (res.ok) {
        setEditingEvent(null);
        loadRequests();
      }
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEventReject = async (id: string) => {
    setActionLoading(id);
    try {
      await fetch('/api/admin/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type: 'event', action: 'reject' }),
      });
      loadRequests();
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const pendingPhotos = photos.filter((p) => p.status === 'PENDING');
  const pendingEvents = eventRequests.filter((r) => r.status === 'PENDING');
  const totalPending = pendingPhotos.length + pendingEvents.length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Solicitações</h1>
          <p className="mt-1 text-sm text-polar-400">
            {totalPending > 0
              ? `${totalPending} pendente(s)`
              : 'Nenhuma solicitação pendente'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING')}
            className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === 'ALL'
                ? 'bg-cyan-500/10 text-cyan-400'
                : 'text-polar-400 hover:text-white'
            }`}
          >
            <History size={12} />
            {statusFilter === 'ALL' ? 'Mostrando histórico' : 'Ver histórico'}
          </button>
          <Button variant="ghost" onClick={loadRequests} leftIcon={<RefreshCw size={16} />}>
            Atualizar
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-navy-800 pb-3">
        <button
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'events' ? 'bg-cyan-500/10 text-cyan-400' : 'text-polar-400 hover:text-white'
          }`}
        >
          <Calendar size={14} />
          Eventos ({statusFilter === 'PENDING' ? pendingEvents.length : eventRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('photos')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'photos' ? 'bg-cyan-500/10 text-cyan-400' : 'text-polar-400 hover:text-white'
          }`}
        >
          <Camera size={14} />
          Fotos ({statusFilter === 'PENDING' ? pendingPhotos.length : photos.length})
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-polar-400">Carregando...</div>
      ) : (
        <>
          {/* Photo approval modal */}
          {editingPhoto && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="mx-4 w-full max-w-md rounded-xl border border-navy-800 bg-navy-950 p-6">
                <h3 className="text-lg font-semibold text-white">Aprovar Foto</h3>
                <p className="mt-1 text-sm text-polar-400">Por: {editingPhoto.member.name}</p>

                <div className="mt-4">
                  <img src={editingPhoto.url} alt="Preview" className="w-full h-40 object-cover rounded-lg" />
                </div>

                <div className="mt-4 space-y-3">
                  <Input
                    id="photo-title"
                    label="Legenda / Título"
                    value={photoForm.title}
                    onChange={(e) => setPhotoForm({...photoForm, title: e.target.value})}
                    placeholder="Ex: Space Marine Ultramarines"
                  />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-polar-300">Categoria na Galeria</label>
                    <select value={photoForm.category} onChange={(e) => setPhotoForm({...photoForm, category: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none">
                      <option value="miniaturas">Miniaturas</option>
                      <option value="eventos">Eventos</option>
                      <option value="encontros">Encontros</option>
                      <option value="pinturas">Pinturas</option>
                      <option value="geral">Geral</option>
                    </select>
                  </div>
                </div>

                <div className="mt-6 flex gap-2">
                  <Button onClick={() => handlePhotoAction(editingPhoto.id, 'approve', photoForm.title, photoForm.category)} disabled={actionLoading === editingPhoto.id} leftIcon={<Check size={14} />}>
                    Aprovar e Adicionar à Galeria
                  </Button>
                  <Button variant="secondary" onClick={() => setEditingPhoto(null)}>Cancelar</Button>
                </div>
              </div>
            </div>
          )}

          {/* Event approval modal */}
          {editingEvent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="mx-4 w-full max-w-lg rounded-xl border border-navy-800 bg-navy-950 p-6">
                <h3 className="text-lg font-semibold text-white">Aprovar e Publicar Evento</h3>
                <p className="mt-1 text-sm text-polar-400">
                  Solicitado por: {editingEvent.member.name}
                </p>

                <div className="mt-4 space-y-3">
                  <Input
                    id="event-title"
                    label="Título"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  />
                  <Textarea
                    id="event-desc"
                    label="Descrição"
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                    className="min-h-[100px]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      id="event-date"
                      type="date"
                      label="Data"
                      value={eventForm.date}
                      onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    />
                    <Input
                      id="event-time"
                      label="Horário"
                      value={eventForm.time}
                      onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                    />
                  </div>
                  <Input
                    id="event-location"
                    label="Local"
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  />
                </div>

                <div className="mt-6 flex gap-2">
                  <Button
                    onClick={handleEventApprove}
                    disabled={actionLoading === editingEvent.id}
                    leftIcon={<Check size={14} />}
                  >
                    Aprovar e Publicar
                  </Button>
                  <Button variant="secondary" onClick={() => setEditingEvent(null)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Events tab */}
          {activeTab === 'events' && (
            <div>
              {eventRequests.length === 0 ? (
                <EmptyState text="Nenhuma solicitação de evento" />
              ) : (
                <div className="space-y-4">
                  {eventRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl border border-navy-800 bg-navy-900/50 p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-white">{req.title}</h3>
                          <p className="mt-1 text-sm text-polar-300 line-clamp-2">{req.description}</p>
                          <div className="mt-3 flex items-center gap-4 text-xs text-polar-500">
                            <span className="flex items-center gap-1"><Clock size={10} /> {req.date} {req.time && `às ${req.time}`}</span>
                            <span>Por: {req.member.name}</span>
                          </div>
                          {req.adminNotes && (
                            <p className="mt-2 text-xs text-polar-500 italic">Nota: {req.adminNotes}</p>
                          )}
                        </div>
                        <StatusBadge status={req.status} />
                      </div>
                      {req.status === 'PENDING' && (
                        <div className="mt-4 flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => openEventApproval(req)}
                            disabled={actionLoading === req.id}
                            leftIcon={<Check size={14} />}
                          >
                            Aprovar
                          </Button>
                          <button
                            onClick={() => handleEventReject(req.id)}
                            disabled={actionLoading === req.id}
                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-1.5 text-xs text-red-400 transition-colors hover:bg-red-500/20"
                          >
                            Rejeitar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Photos tab */}
          {activeTab === 'photos' && (
            <div>
              {photos.length === 0 ? (
                <EmptyState text="Nenhuma foto enviada" />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {photos.map((photo) => (
                    <div key={photo.id} className="overflow-hidden rounded-xl border border-navy-800 bg-navy-900/50">
                      <div className="h-48 overflow-hidden">
                        <img src={photo.url} alt={photo.title || 'Foto'} className="h-full w-full object-cover" />
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          {photo.title && <h3 className="text-sm font-medium text-white">{photo.title}</h3>}
                          <StatusBadge status={photo.status} />
                        </div>
                        {photo.description && <p className="mt-1 text-xs text-polar-400">{photo.description}</p>}
                        <p className="mt-2 text-xs text-polar-500">Por: {photo.member.name}</p>
                        {photo.status === 'PENDING' && (
                          <div className="mt-3 flex gap-2">
                            <Button size="sm" onClick={() => openPhotoApproval(photo)} disabled={actionLoading === photo.id} leftIcon={<Check size={14} />} className="flex-1">
                              Aprovar
                            </Button>
                            <button onClick={() => handlePhotoAction(photo.id, 'reject')} disabled={actionLoading === photo.id} className="flex-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20">
                              <X size={14} className="mx-auto" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'PENDING') return <Badge variant="warning">Pendente</Badge>;
  if (status === 'APPROVED') return <Badge variant="success">Aprovado</Badge>;
  if (status === 'REJECTED') return <Badge variant="error">Rejeitado</Badge>;
  return null;
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-12 text-center">
      <p className="text-polar-400">{text}</p>
    </div>
  );
}

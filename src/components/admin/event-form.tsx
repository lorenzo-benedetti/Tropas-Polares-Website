'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Textarea } from '@/components/ui';
import { Save, ArrowLeft, Upload, Trash2, FileText, CheckCircle2 } from 'lucide-react';
import { fromLocalInput } from '@/lib/datetime-brt';
import Link from 'next/link';

interface EventFormData {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  coverImage: string;
  maxParticipants: string;
  googleFormUrl: string;
  isPaid: boolean;
  price: string;
  published: boolean;
  featured: boolean;
  recurrence: string;
  recurrenceDay: string;
  responsibleName: string;
  membersOnly: boolean;
  feeNote: string;
  registrationEnabled: boolean;
  registrationOpensAt: string; // datetime-local
  registrationClosesAt: string; // datetime-local
  waitlistEnabled: boolean;
  showParticipants: boolean;
  highlightOnHome: boolean;
  regulationText: string;
  regulationPdfUrl: string;
}



interface EventFormProps {
  initialData?: Partial<EventFormData> & { id?: string };
  isEditing?: boolean;
  /** 'member' = membro dono editando o próprio evento (sem publicar/destacar) */
  mode?: 'admin' | 'member';
}

export function EventForm({ initialData, isEditing = false, mode = 'admin' }: EventFormProps) {
  const isMember = mode === 'member';
  const basePath = isMember ? '/membros/eventos' : '/admin/eventos';
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [form, setForm] = useState<EventFormData>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    date: initialData?.date || '',
    time: initialData?.time || '',
    location: initialData?.location || 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR',
    coverImage: initialData?.coverImage || '',
    maxParticipants: initialData?.maxParticipants || '',
    googleFormUrl: initialData?.googleFormUrl || '',
    isPaid: initialData?.isPaid ?? false,
    price: initialData?.price || '',
    published: initialData?.published ?? false,
    featured: initialData?.featured ?? false,
    recurrence: initialData?.recurrence || '',
    recurrenceDay: initialData?.recurrenceDay || '',
    responsibleName: initialData?.responsibleName || '',
    membersOnly: initialData?.membersOnly ?? false,
    feeNote: initialData?.feeNote || '',
    registrationEnabled: initialData?.registrationEnabled ?? true,
    registrationOpensAt: initialData?.registrationOpensAt || '',
    registrationClosesAt: initialData?.registrationClosesAt || '',
    waitlistEnabled: initialData?.waitlistEnabled ?? true,
    showParticipants: initialData?.showParticipants ?? false,
    highlightOnHome: initialData?.highlightOnHome ?? false,
    regulationText: initialData?.regulationText || '',
    regulationPdfUrl: initialData?.regulationPdfUrl || '',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'eventos');

      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener('progress', (evt) => {
        if (evt.lengthComputable) {
          const progress = Math.round((evt.loaded / evt.total) * 100);
          setUploadProgress(progress);
        }
      });

      xhr.addEventListener('load', async () => {
        if (xhr.status === 200) {
          const data = JSON.parse(xhr.responseText);
          if (data.url) {
            setForm((prev) => ({
              ...prev,
              coverImage: data.url,
            }));
            setUploadProgress(0);
          }
        } else {
          const data = JSON.parse(xhr.responseText);
          setError(data.error || 'Erro ao fazer upload');
        }
        setIsUploading(false);
      });

      xhr.addEventListener('error', () => {
        setError('Erro na conexão durante upload');
        setIsUploading(false);
      });

      xhr.open('POST', '/api/upload');
      xhr.send(formData);
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer upload');
      setIsUploading(false);
    }
  };

  const clearImage = () => {
    setForm((prev) => ({
      ...prev,
      coverImage: '',
    }));
    setUploadProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const payload = {
        title: form.title,
        description: form.description,
        date: form.date,
        time: form.time,
        location: form.location,
        coverImage: form.coverImage || undefined,
        maxParticipants: form.maxParticipants ? parseInt(form.maxParticipants) : null,
        googleFormUrl: form.googleFormUrl || undefined,
        isPaid: form.isPaid,
        price: form.isPaid && form.price ? parseFloat(form.price) : 0,
        published: form.published,
        featured: form.featured,
        recurrence: form.recurrence || null,
        recurrenceDay: form.recurrenceDay || null,
        responsibleName: form.responsibleName,
        membersOnly: form.membersOnly,
        feeNote: form.isPaid ? form.feeNote || null : null,
        registrationEnabled: form.registrationEnabled,
        registrationOpensAt: fromLocalInput(form.registrationOpensAt),
        registrationClosesAt: fromLocalInput(form.registrationClosesAt),
        waitlistEnabled: form.waitlistEnabled,
        showParticipants: form.showParticipants,
        highlightOnHome: form.highlightOnHome,
        regulationText: form.regulationText || null,
        regulationPdfUrl: form.regulationPdfUrl || null,
      };

      const url = isEditing
        ? `/api/events/${initialData?.id}`
        : '/api/events';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const saved = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(saved.error || 'Erro ao salvar evento');
      }

      // Volta para a página do evento (inscritos), ou abre o evento recém-criado
      router.push(saved?.id ? `${basePath}/${saved.id}` : basePath);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar evento');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left column */}
        <div className="space-y-4">
          <Input
            id="title"
            name="title"
            label="Título do Evento *"
            placeholder="Ex: Encontro de Sábado - Pintura"
            value={form.title}
            onChange={handleChange}
            required
          />

          <Input
            id="responsibleName"
            name="responsibleName"
            label="Nome do responsável *"
            placeholder="Quem organiza e responde pelo evento"
            value={form.responsibleName}
            onChange={handleChange}
            required
          />

          <Textarea
            id="description"
            name="description"
            label="Descrição *"
            placeholder="Descreva o evento..."
            value={form.description}
            onChange={handleChange}
            required
            className="min-h-[150px]"
          />

          <Input
            id="location"
            name="location"
            label="Local *"
            placeholder="Endereço do evento"
            value={form.location}
            onChange={handleChange}
            required
          />

          <Input
            id="coverImage"
            name="coverImage"
            label="Imagem de Capa"
            placeholder="https://..."
            value={form.coverImage}
            onChange={handleChange}
            helperText="Cole a URL ou faça upload de arquivo"
          />

          {/* Image Upload Section */}
          <div className="rounded-lg border border-navy-700 bg-navy-900/50 p-4">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-navy-600 px-4 py-6 transition-colors hover:border-cyan-400 hover:bg-navy-800/50">
              <Upload className="h-5 w-5 text-cyan-400" />
              <span className="text-sm text-polar-300">
                {isUploading ? `Enviando ${uploadProgress}%...` : 'Clique para fazer upload de arquivo'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>

            {/* Image Preview */}
            {form.coverImage && (
              <div className="mt-4 space-y-3">
                <div className="relative h-48 overflow-hidden rounded-lg">
                  <img
                    src={form.coverImage}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-500/10 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                  Remover imagem
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              id="date"
              name="date"
              type="date"
              label="Data *"
              value={form.date}
              onChange={handleChange}
              required
            />
            <Input
              id="time"
              name="time"
              label="Horário *"
              placeholder="14:30"
              value={form.time}
              onChange={handleChange}
              required
            />
          </div>

          {/* Recurrence */}
          <div className="rounded-lg border border-navy-800 bg-navy-900/30 p-4 space-y-3">
            <label className="text-sm font-medium text-polar-300">Recorrência</label>
            <select
              name="recurrence"
              value={form.recurrence}
              onChange={(e) => setForm((prev) => ({ ...prev, recurrence: e.target.value }))}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="">Evento único</option>
              <option value="WEEKLY">Semanal</option>
              <option value="BIWEEKLY">Quinzenal</option>
              <option value="MONTHLY">Mensal</option>
            </select>
            {form.recurrence && (
              <select
                name="recurrenceDay"
                value={form.recurrenceDay}
                onChange={(e) => setForm((prev) => ({ ...prev, recurrenceDay: e.target.value }))}
                className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="">Dia da semana...</option>
                <option value="segunda">Segunda-feira</option>
                <option value="terca">Terça-feira</option>
                <option value="quarta">Quarta-feira</option>
                <option value="quinta">Quinta-feira</option>
                <option value="sexta">Sexta-feira</option>
                <option value="sabado">Sábado</option>
                <option value="domingo">Domingo</option>
              </select>
            )}
            {form.recurrence && (
              <p className="text-xs text-polar-500">
                Ex: &quot;Quinta da Pintura&quot; — evento que ocorre toda semana na quinta-feira.
              </p>
            )}
          </div>

          <Input
            id="maxParticipants"
            name="maxParticipants"
            type="number"
            label="Número de inscrições (vagas)"
            placeholder="Vazio = ilimitado"
            min={1}
            helperText={form.maxParticipants ? undefined : 'Inscrições ilimitadas'}
            value={form.maxParticipants}
            onChange={handleChange}
          />

          {/* Inscrições pelo site */}
          <div className="space-y-3 rounded-lg border border-navy-800 bg-navy-900/30 p-4">
            <p className="text-sm font-semibold text-white">Inscrições pelo site</p>
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" name="registrationEnabled" checked={form.registrationEnabled} onChange={handleChange} className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500" />
              <span className="text-sm text-polar-200">Receber inscrições (login Google)</span>
            </label>
            {form.registrationEnabled && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input id="registrationOpensAt" name="registrationOpensAt" type="datetime-local" label="Abrem em" value={form.registrationOpensAt} onChange={handleChange} helperText="Vazio = já abertas" />
                  <Input id="registrationClosesAt" name="registrationClosesAt" type="datetime-local" label="Encerram em" value={form.registrationClosesAt} onChange={handleChange} helperText="Vazio = fim do dia do evento" />
                </div>
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" name="waitlistEnabled" checked={form.waitlistEnabled} onChange={handleChange} className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500" />
                  <span className="text-sm text-polar-200">Lista de espera quando lotar</span>
                </label>
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" name="showParticipants" checked={form.showParticipants} onChange={handleChange} className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500" />
                  <span className="text-sm text-polar-200">Mostrar a lista de inscritos no site (só nomes)</span>
                </label>
              </>
            )}
          </div>

          {/* Google Forms / Docs Integration */}
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="text-cyan-400" size={18} />
              <h3 className="text-sm font-semibold text-white">Inscrições via Google (Forms, Docs ou Planilha)</h3>
            </div>
            <p className="text-xs text-polar-300">
              Cole o link do Google Forms, documento Google Docs ou planilha onde os inscritos serão registrados.
              O site exibirá botão de inscrição destacado e poderá embutir o formulário diretamente na página do evento.
            </p>

            <Input
              id="googleFormUrl"
              name="googleFormUrl"
              label="Link Google Forms / Docs"
              placeholder="https://forms.gle/... ou https://docs.google.com/forms/..."
              value={form.googleFormUrl}
              onChange={handleChange}
              helperText="Deixe em branco caso prefira utilizar o formulário nativo padrão do site"
            />

            {form.googleFormUrl && (
              <div className="flex items-start gap-2 rounded-lg bg-navy-900/80 p-3 text-xs text-polar-300 border border-navy-800">
                <CheckCircle2 size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-cyan-300">Integração ativa: </span>
                  {form.googleFormUrl.includes('docs.google.com/forms') ? (
                    <span>Formulário oficial detectado — será embutido diretamente na página do evento com opção de tela cheia.</span>
                  ) : form.googleFormUrl.includes('forms.gle') ? (
                    <span>Link curto do Google Forms detectado — exibirá botão direto para o participante responder em nova aba.</span>
                  ) : form.googleFormUrl.includes('docs.google.com/document') ? (
                    <span>Documento Google detectado — exibirá botão e card para acesso ao documento/ficha.</span>
                  ) : form.googleFormUrl.includes('docs.google.com/spreadsheets') ? (
                    <span>Planilha Google detectada — exibirá botão de acesso à lista/chaveamento.</span>
                  ) : (
                    <span>Link externo configurado — participantes serão direcionados a esse link para inscrição.</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Checkboxes */}
          <div className="space-y-3 rounded-lg border border-navy-800 bg-navy-900/30 p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="isPaid"
                checked={form.isPaid}
                onChange={handleChange}
                className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-polar-200">
                Evento com taxa
              </span>
            </label>
            {form.isPaid && (
              <Input
                id="price"
                name="price"
                type="number"
                placeholder="Valor (ex: 25.00)"
                value={form.price}
                onChange={handleChange}
                helperText="Valor em reais. O site não cobra: a diretoria marca quem pagou na lista de inscritos."
              />
            )}
            {form.isPaid && (
              <Input
                id="feeNote"
                name="feeNote"
                placeholder="Como pagar (ex.: Pix na sede, no dia do evento)"
                value={form.feeNote}
                onChange={handleChange}
              />
            )}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="membersOnly"
                checked={form.membersOnly}
                onChange={handleChange}
                className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-polar-200">
                Somente para membros
              </span>
            </label>
            {isMember ? (
              <p className="rounded-lg border border-navy-800 bg-navy-950/40 px-3 py-2 text-xs text-polar-400">
                Publicar no site e destacar na Home são feitos pela administração. Quando terminar de montar o
                evento, use &quot;Enviar para publicação&quot;.
              </p>
            ) : (
              <>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="published"
                    checked={form.published}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-sm text-polar-200">
                    Publicar evento (visível no site)
                  </span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="highlightOnHome"
                    checked={form.highlightOnHome}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-sm text-polar-200">
                    Banner de destaque no topo da Home
                    <span className="block text-xs text-polar-500">
                      Só um evento por vez. Some sozinho quando as inscrições encerram ou o evento passa.
                    </span>
                  </span>
                </label>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Regulamento */}
      <div className="space-y-3 rounded-lg border border-navy-800 bg-navy-900/30 p-4">
        <p className="text-sm font-semibold text-white">Regulamento (opcional)</p>
        <Input
          id="regulationPdfUrl"
          name="regulationPdfUrl"
          label="Link do PDF do regulamento"
          placeholder="https://... ou /docs/arquivo.pdf"
          value={form.regulationPdfUrl}
          onChange={handleChange}
          helperText="Aparece como botão “Baixar PDF” na página do evento."
        />
        <Textarea
          id="regulationText"
          name="regulationText"
          label="Texto do regulamento"
          value={form.regulationText}
          onChange={handleChange}
          className="min-h-[220px] font-mono text-xs"
          helperText="Formatação: ## Capítulo, ### Seção, **negrito**, - item de lista, tabelas com | coluna | coluna |. Aparece em “Ler regulamento”, com opção de imprimir."
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 border-t border-navy-800 pt-6">
        <Button type="submit" isLoading={isLoading} leftIcon={<Save size={16} />}>
          {isEditing ? 'Salvar Alterações' : 'Criar Evento'}
        </Button>
        <Link href={isMember ? '/membros' : '/admin/eventos'}>
          <Button type="button" variant="ghost" leftIcon={<ArrowLeft size={16} />}>
            Voltar
          </Button>
        </Link>
      </div>
    </form>
  );
}

import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';

/**
 * Auditoria: registro permanente de ações.
 * Não existe rota para apagar ou editar registros de auditoria.
 */

export type AuditActorType = 'ADMIN' | 'MEMBER' | 'PUBLIC' | 'SYSTEM';

export interface AuditActor {
  type: AuditActorType;
  id?: string | null;
  name: string;
  email?: string | null;
}

export const SYSTEM_ACTOR: AuditActor = { type: 'SYSTEM', name: 'Sistema' };

export type AuditChanges = Record<string, { de: unknown; para: unknown }>;

export interface AuditEntry {
  actor: AuditActor;
  action: string;
  entity: string;
  entityId?: string | null;
  eventId?: string | null;
  campaignId?: string | null;
  summary: string;
  changes?: AuditChanges | null;
}

/** Ator a partir da sessão de administrador (requireAuth). */
export function adminActor(user: { id?: string; name?: string | null; email?: string | null }): AuditActor {
  return { type: 'ADMIN', id: user.id ?? null, name: user.name || user.email || 'Administrador', email: user.email ?? null };
}

function normalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (value === undefined) return null;
  return value;
}

/**
 * Diferença campo a campo entre dois objetos (só os campos listados).
 * Retorna null quando nada mudou.
 */
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
  fields: (keyof T)[],
): AuditChanges | null {
  const changes: AuditChanges = {};
  for (const field of fields) {
    if (!(field in after)) continue;
    const de = normalize(before[field]);
    const para = normalize(after[field]);
    if (JSON.stringify(de) !== JSON.stringify(para)) changes[String(field)] = { de, para };
  }
  return Object.keys(changes).length ? changes : null;
}

/**
 * Grava um registro de auditoria. Nunca interrompe a ação principal:
 * se a gravação falhar, o erro vai para o log do servidor.
 */
export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorType: entry.actor.type,
        actorId: entry.actor.id ?? null,
        actorName: entry.actor.name,
        actorEmail: entry.actor.email ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        eventId: entry.eventId ?? null,
        campaignId: entry.campaignId ?? null,
        summary: entry.summary.slice(0, 500),
        changes: entry.changes ? (entry.changes as Prisma.InputJsonValue) : Prisma.JsonNull,
      },
    });
  } catch (error) {
    console.error('AUDIT LOG FAILED:', entry.action, entry.entityId, error);
  }
}

/** Rótulos legíveis das ações (tela de auditoria e CSV). */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  EVENT_CREATE: 'Evento criado',
  EVENT_UPDATE: 'Evento alterado',
  EVENT_DELETE: 'Evento excluído',
  EVENT_FORM_UPDATE: 'Formulário de inscrição alterado',
  EVENT_PUBLISH: 'Evento publicado',
  EVENT_PUBLISH_REQUEST: 'Membro pediu a publicação',
  EVENT_PUBLISH_CANCEL: 'Membro cancelou o pedido de publicação',
  REGISTRATION_CREATE: 'Inscrição feita',
  REGISTRATION_WAITLIST: 'Entrou na lista de espera',
  REGISTRATION_CONFIRM: 'Inscrição confirmada',
  REGISTRATION_REJECT: 'Inscrição recusada',
  REGISTRATION_REMOVE: 'Retirado do evento',
  REGISTRATION_RESTORE: 'Inscrição reativada',
  REGISTRATION_PROMOTE: 'Saiu da lista de espera',
  REGISTRATION_CANCEL: 'Inscrição cancelada pelo participante',
  REGISTRATION_FEE: 'Taxa marcada/desmarcada',
  REGISTRATIONS_EXPORT: 'Lista exportada (CSV)',
  ADMIN_ADD: 'Administrador adicionado',
  ADMIN_REMOVE: 'Administrador removido',
  ADMIN_RESET_2FA: '2FA de administrador redefinido',
  CAMPAIGN_PROPOSE: 'Campanha proposta por membro',
  CAMPAIGN_CREATE: 'Campanha criada',
  CAMPAIGN_APPROVE: 'Proposta de campanha aprovada',
  CAMPAIGN_REJECT: 'Proposta de campanha recusada',
  CAMPAIGN_UPDATE: 'Campanha alterada',
  CAMPAIGN_DELETE: 'Campanha excluída',
  CAMPAIGN_PUBLISH: 'Campanha publicada',
  CAMPAIGN_UNPUBLISH: 'Campanha despublicada',
  CAMPAIGN_PUBLISH_REQUEST: 'Mestre pediu a publicação',
  CAMPAIGN_PUBLISH_CANCEL: 'Mestre cancelou o pedido de publicação',
  CAMPAIGN_ROUND_START: 'Rodada iniciada',
  CAMPAIGN_ROUND_UPDATE: 'Rodada alterada',
  CAMPAIGN_ROUND_REMINDER: 'Lembrete de rodada enviada ao mestre',
  CAMPAIGN_FINISH: 'Campanha encerrada',
  CAMPAIGN_NOTICE_CREATE: 'Aviso publicado',
  CAMPAIGN_NOTICE_DELETE: 'Aviso apagado',
  CAMPAIGN_PLAYER_JOIN: 'Jogador se inscreveu',
  CAMPAIGN_PLAYER_LEAVE: 'Jogador saiu',
  CAMPAIGN_PLAYER_APPROVE: 'Inscrição de jogador aprovada',
  CAMPAIGN_PLAYER_REJECT: 'Inscrição de jogador recusada',
  CAMPAIGN_PLAYER_REMOVE: 'Jogador retirado',
  CAMPAIGN_PLAYER_UPDATE: 'Jogador alterado',
  CAMPAIGN_MATCH_CREATE: 'Partida registrada',
  CAMPAIGN_MATCH_CONFIRM: 'Partida confirmada',
  CAMPAIGN_MATCH_REJECT: 'Partida contestada/recusada',
  CAMPAIGN_MATCH_UPDATE: 'Partida corrigida',
  CAMPAIGN_MATCH_DELETE: 'Partida apagada',
};

import type { FormFieldType, Prisma, RegistrationStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { logAudit, type AuditActor } from '@/lib/audit';

/**
 * Migração única: transforma o Tropas Parade 2027 (antes fixo no código) em um
 * evento cadastrado, com 3 modalidades, perguntas, regulamento e PDF, e copia as
 * inscrições da tabela antiga `parade_registrations` (que é mantida intacta).
 * Pode ser executada mais de uma vez: se o evento já existir, nada é feito.
 */

export const PARADE_2027_SLUG = 'tropas-parade-2027';

const REGULATION_MD = "**Sábado, 5 de junho de 2027 · Sede do Tropas Polares, Curitiba**\n\nInscrições: categorias dos associados abertas de 15 de dezembro de 2026 a 29 de maio de 2027. Parade Aberto, para o público em geral, de 1º de fevereiro a 29 de maio de 2027. Todas as inscrições são feitas pelo site tropaspolares.com.br.\n\n## Capítulo I · Disposições gerais\n\n**Art. 1º** O Tropas Parade é a celebração anual do aniversário do Tropas Polares e a vitrine da pintura de seus associados. A edição de 2027 tem três partes, cada uma com regras próprias:\n\n- **Mostra Tropas**: Exposição não competitiva, exclusiva para associados.\n- **Troféus Tropas**: Concurso exclusivo para associados, com voto dos presentes e painel de juízes.\n- **Parade Aberto**: Concurso aberto a qualquer pessoa, julgado somente por júri.\n\n**Art. 2º** O calendário do Parade 2027 é o seguinte:\n\n| Data | Etapa |\n| --- | --- |\n| 15/12/2026 | Abertura das inscrições da Mostra Tropas e dos Troféus Tropas |\n| 01/02/2027 | Abertura das inscrições do Parade Aberto |\n| 05/03/2027 | Data-limite de associação para competir nos Troféus Tropas |\n| 29/05/2027 (sábado) | Encerramento de todas as inscrições |\n| 04/06/2027, 15h, a 05/06/2027, 12h | Entrega das peças na sede |\n| 05/06/2027, 14h30 às 18h | Votação e julgamento |\n| 05/06/2027, após a votação | Premiação; em seguida, retirada das peças |\n\n**Art. 3º** As inscrições de todas as partes do Parade são feitas exclusivamente pelo site tropaspolares.com.br.\n\n**Art. 4º** Em todo o Parade, julga-se a pintura. A montagem, a conversão e a impressão 3D das peças podem ter sido feitas por qualquer pessoa. Miniaturas impressas em 3D, de qualquer fabricante ou de autoria própria, são aceitas. As peças não precisam seguir regras de nenhum jogo.\n\n**Art. 5º** É proibido expor, em qualquer parte do Parade, inclusive na Mostra Tropas, peças pintadas por pessoa diferente do inscrito. A única exceção são as categorias Melhor Exército e Gathering of Might, desde que, cumulativamente:\n\n- **I.** as peças pintadas por terceiros somem menos de 1/10 (um décimo) dos modelos do exército; e\n- **II.** essas peças estejam identificadas, com o nome do outro pintor no cartão da inscrição.\n\n**Art. 6º** Ao se inscrever, o participante autoriza o Tropas Polares a usar fotografias de suas peças, com o devido crédito, em redes sociais e materiais de divulgação.\n\n**Art. 7º** O clube zela pelas peças sob sua guarda, mas não se responsabiliza por danos ocorridos no transporte ou no manuseio pelo próprio participante.\n\n**Art. 8º** Casos não previstos neste regulamento são decididos pela diretoria do Tropas Polares.\n\n## Capítulo II · Mostra Tropas\n\n**Art. 9º** A Mostra Tropas é uma exposição não competitiva. Todo associado é convidado a expor ao menos uma peça pintada por ele, nova ou antiga, já exposta ou não.\n\n**Art. 10.** Não há julgamento nem classificação na Mostra. Cada participante recebe certificado e tem direito a sessão no estúdio fotográfico do evento.\n\n**Art. 11.** A inscrição na Mostra é feita pelo site, até o dia da entrega, com formulário simples (nome e número de peças), apenas para o planejamento do espaço.\n\n## Capítulo III · Troféus Tropas\n\n### Seção I · Participação\n\n**Art. 12.** Podem competir nos Troféus Tropas os associados do Tropas Polares com mensalidade em dia desde, no mínimo, 5 de março de 2027 até a premiação. Não associados não participam desta parte; para eles existe o Parade Aberto (Capítulo IV).\n\n### Seção II · Regras para as peças\n\n**Art. 13.** A peça deve ter sido pintada pelo próprio associado, observado o art. 5º. Peças que o associado pintou por encomenda para terceiros são aceitas, se o dono autorizar a exposição.\n\n**Art. 14.** **Peça inédita.** A peça não pode ter sido inscrita em nenhuma edição anterior do Parade, em nenhuma categoria. Não importa quando foi pintada, e nenhuma categoria dos Troféus Tropas exige foto da peça no primer nem código de validação.\n\nParágrafo único. Na categoria Melhor Exército, um exército já inscrito em Parade anterior pode voltar a competir se tiver recebido, desde o último Parade, pelo menos três unidades novas de múltiplos modelos.\n\n**Art. 15.** Cada associado pode inscrever até duas peças por categoria, e a mesma peça só pode ser inscrita em uma categoria.\n\n**Art. 16.** Ninguém pode se inscrever em categoria na qual já tenha conquistado o 1º lugar em edição anterior, considerada a categoria equivalente dos regulamentos de 2026.\n\n**Art. 17.** Em caso de dúvida sobre a categoria adequada, a organização decide e pode transferir a peça de categoria.\n\n### Seção III · Categorias\n\n**Art. 18.** As categorias dos Troféus Tropas são as seguintes. Salvo indicação em contrário, a escala é de 25 mm a 40 mm, e as medidas de base (diâmetro) e de altura total são máximas.\n\n| Categoria | O que entra | Base | Altura |\n| --- | --- | --- | --- |\n| Melhor Miniatura | Uma figura de infantaria | 60 mm | 100 mm |\n| Melhor Modelo Heroico | Figura de médio porte, em base cênica elevada ou montada em animal ou veículo pequeno | 80 mm | 150 mm |\n| Melhor Modelo Épico | Veículo, máquina de guerra, monstro ou montaria de grande porte (escala de 25 mm a 100 mm) | 300 mm | 400 mm |\n| Melhor Esquadrão | De 3 a 20 modelos individuais | 80 mm cada | 150 mm |\n| Melhor Exército | De 21 a 100 modelos individuais, em pelo menos 3 unidades | Livre | Livre |\n| Gathering of Might | 101 modelos individuais ou mais | Livre | Livre |\n| Melhor Diorama ou Vinheta | Uma ou mais figuras numa cena que conta uma história | 300 × 300 mm | 400 mm |\n| Safra do Ano | Conjunto de no mínimo 5 peças pintadas desde o Parade 2026 | Área de 60 × 40 cm | Livre |\n| Coleção do Associado | Conjunto de no mínimo 5 peças inéditas, de qualquer época | Área de 60 × 40 cm | Livre |\n| Novos Pintores | Uma peça única, de associado iniciante aprovado pela diretoria | Livre | Livre |\n| Pincel de Ouro | Qualquer peça única ou diorama, de qualquer tamanho e escala | Livre | Livre |\n\n**Art. 19.** Nas categorias de modelos individuais, a base pode ser decorada, mas não pode chamar mais atenção do que o próprio modelo. Nas categorias Melhor Esquadrão, Melhor Exército e Gathering of Might, as figuras devem estar em bases individuais; não são aceitos dioramas com bases encaixadas nem modelos colados entre si.\n\n### Seção IV · Regras especiais\n\n**Art. 20.** As categorias Safra do Ano e Coleção do Associado seguem as seguintes regras comuns:\n\n- **I.** o conjunto pode misturar tipos e escalas, como infantaria, veículos, monstros, bustos e dioramas;\n- **II.** o conjunto deve ter no mínimo 5 peças, sem máximo, e caber inteiramente numa área de 60 × 40 cm, com altura livre; o associado pode usar displays em níveis dentro dessa área;\n- **III.** cada associado pode fazer uma inscrição em cada uma das duas categorias;\n- **IV.** uma peça só pode estar em uma das duas categorias, e em nenhuma outra categoria competitiva;\n- **V.** o voto considera o conjunto: qualidade geral, coerência, volume e apresentação; cada conjunto é exposto com um cartão indicando o número de peças.\n\n**Art. 21.** **Safra do Ano.** Aceita somente peças pintadas desde o Parade 2026 (6 de junho de 2026). Dois associados que não façam parte da diretoria assinam a ficha de inscrição, confirmando que acompanharam a pintura.\n\n**Art. 22.** **Coleção do Associado.** Aceita peças inéditas, pintadas pelo associado em qualquer época, sem regra de data.\n\n**Art. 23.** **Novos Pintores.** Destina-se a associados que começaram a pintar depois do Parade 2026 (6 de junho de 2026).\n\n- **I.** Toda inscrição depende de aprovação da diretoria, que pode pedir fotos de trabalhos anteriores e responde em até 7 dias.\n- **II.** Quem compete em Novos Pintores pode competir também em todas as outras categorias.\n\n**Art. 24.** **Pincel de Ouro.** Reservado a quem venceu mais de uma categoria no Parade anterior, como já previa a categoria Golden Brush do regulamento de 2026. Quem se qualifica pode competir também nas demais categorias, exceto naquelas em que já venceu.\n\n### Seção V · Julgamento\n\n**Art. 25.** A votação ocorre em 5 de junho de 2027, das 14h30 às 18h. Cada pessoa presente, associada ou não, escolhe seus três modelos preferidos em cada categoria (1º, 2º e 3º lugares).\n\n**Art. 26.** O resultado de cada categoria é composto por 66% do voto dos presentes e 34% da escolha do painel de juízes.\n\n- **I.** O painel tem de 3 a 5 juízes, escolhidos pela diretoria entre membros do Pincel de Ouro e vencedores de edições anteriores.\n- **II.** Na categoria Pincel de Ouro, o resultado é 100% do painel, formado por juízes que não estejam competindo nela.\n\n**Art. 27.** Ninguém vota nem julga em categoria na qual esteja inscrito.\n\n**Art. 28.** Em caso de empate, vence o modelo com mais votos de 1º lugar; persistindo o empate, o com mais votos de 2º lugar e, depois, de 3º lugar. Se o empate continuar, decide a colocação dada pelo painel de juízes, que pode, se necessário, emitir voto unificado.\n\n### Seção VI · Premiação\n\n**Art. 29.** A premiação de cada categoria depende do número de inscritos:\n\n| Inscritos na categoria | Prêmio |\n| --- | --- |\n| 7 ou mais | Troféus de 1º, 2º e 3º lugar |\n| 3 a 6 | Troféu de 1º lugar e certificados de 2º e 3º lugar |\n| 1 ou 2 | Certificado de vencedor |\n\n**Art. 30.** Os vencedores mantêm o título por um ano. Quem vencer mais de uma categoria pode disputar o Pincel de Ouro na edição seguinte.\n\n## Capítulo IV · Parade Aberto\n\n### Seção I · Participação\n\n**Art. 31.** O Parade Aberto é aberto a qualquer pessoa, associada ou não, incluindo membros do Pincel de Ouro. Os juízes do Parade Aberto não podem se inscrever nele.\n\n### Seção II · Categorias\n\n**Art. 32.** O Parade Aberto tem duas categorias. Não há categorias de múltiplos modelos nem de diorama no Parade Aberto.\n\n| Categoria | O que entra | Base | Altura |\n| --- | --- | --- | --- |\n| A1 — Miniatura Individual | Uma figura, escala de 25 mm a 40 mm | 60 mm | 100 mm |\n| A2 — Modelo Grande | Uma peça única maior que as da A1 (figura montada, monstro, veículo ou busto) | 300 mm | 400 mm |\n\n### Seção III · Regras para as peças\n\n**Art. 33.** A peça deve ter sido pintada integralmente pelo inscrito, observado o art. 4º.\n\n**Art. 34.** A peça não pode ter sido inscrita em Parade anterior nem premiada (1º a 3º lugar, ouro, prata ou bronze) em outro concurso de pintura.\n\n**Art. 35.** É permitida uma inscrição por pessoa em cada categoria.\n\n### Seção IV · Inscrição e comprovação\n\n**Art. 36.** A inscrição é feita pelo site tropaspolares.com.br, de 1º de fevereiro a 29 de maio de 2027, com nome completo, telefone e, se houver, Instagram ou portfólio.\n\n**Art. 37.** A taxa de inscrição é de R$ 50,00 para não associados, válida para as duas categorias. Associados não pagam.\n\n**Art. 38.** Após a inscrição, a organização envia um código de 6 dígitos. O inscrito deve enviar, por WhatsApp ou e-mail, ao menos duas fotos da peça com o código escrito em papel ao lado: uma com a pintura em andamento e outra da peça pronta.\n\n**Art. 39.** Ao se inscrever, o participante declara ser o autor da pintura. Se a organização comprovar o contrário, a peça é desclassificada e o prêmio deve ser devolvido.\n\n**Art. 40.** A entrega das peças é presencial, pelo inscrito ou por um representante, nos horários previstos no art. 2º.\n\n### Seção V · Julgamento\n\n**Art. 41.** O Parade Aberto é julgado por um painel de 3 a 5 juízes, convidados pela diretoria entre profissionais da pintura de miniaturas e pintores premiados em eventos reconhecidos. Não há voto popular.\n\n**Art. 42.** Cada peça é avaliada pelo próprio nível, e não em comparação com as demais. São critérios: técnica de pintura, com peso maior; leitura e composição; criatividade e dificuldade; e apresentação.\n\n**Art. 43.** Os juízes avaliam as peças de forma anônima, sem saber quem as pintou, e decidem em conjunto. As decisões do painel são finais.\n\n### Seção VI · Premiação\n\n**Art. 44.** Cada peça pode receber pin de ouro, prata, bronze ou menção honrosa, sem número fixo por categoria. Pode haver vários de cada nível, ou nenhum.\n\n**Art. 45.** Em cada categoria A1 e A2, o painel escolhe a melhor entre as peças que receberam ouro, e ela recebe troféu.\n\n**Art. 46.** Todos os inscritos podem levar sua peça ao estúdio fotográfico do evento.\n\n---\n\n*Tropas Polares Associação de Miniaturismo · Curitiba, dezembro de 2026*\n\nDúvidas sobre categorias ou inscrições: fale com a diretoria pelo site tropaspolares.com.br.";

const TROFEU_LABELS: Record<string, string> = {
  'melhor-miniatura': 'Melhor Miniatura',
  'melhor-modelo-heroico': 'Melhor Modelo Heroico',
  'melhor-modelo-epico': 'Melhor Modelo Épico',
  'melhor-esquadrao': 'Melhor Esquadrão',
  'melhor-exercito': 'Melhor Exército',
  'gathering-of-might': 'Gathering of Might',
  'melhor-diorama-vinheta': 'Melhor Diorama ou Vinheta',
  'safra-do-ano': 'Safra do Ano',
  'colecao-do-associado': 'Coleção do Associado',
  'novos-pintores': 'Novos Pintores',
  'pincel-de-ouro': 'Pincel de Ouro',
};

const ABERTO_LABELS: Record<string, string> = {
  'a1-miniatura-individual': 'A1 — Miniatura Individual',
  'a2-modelo-grande': 'A2 — Modelo Grande',
};

type FieldSpec = { key: string; label: string; type: FormFieldType; options?: string[]; required: boolean; helpText?: string };

const TRACKS: {
  key: 'MOSTRA' | 'TROFEUS' | 'ABERTO';
  title: string;
  description: string;
  membersOnly: boolean;
  generateCode: boolean;
  opensAt?: Date;
  feeAmount?: number;
  feeNote?: string;
  fields: FieldSpec[];
}[] = [
  {
    key: 'MOSTRA',
    title: 'Mostra Tropas',
    description:
      'Exposição não competitiva, exclusiva para associados. Traga pelo menos uma peça pintada por você, nova ou antiga, já exposta ou não. Todos os participantes recebem certificado e têm direito a sessão no estúdio fotográfico do evento.',
    membersOnly: true,
    generateCode: false,
    fields: [
      { key: 'pecas', label: 'Quantas peças você pretende expor?', type: 'NUMBER', required: true, helpText: 'Usado apenas para planejar o espaço (Art. 11).' },
      { key: 'aceite', label: 'Sou associado do Tropas Polares e as peças foram pintadas por mim.', type: 'ACCEPT', required: true },
    ],
  },
  {
    key: 'TROFEUS',
    title: 'Troféus Tropas',
    description:
      'Concurso exclusivo para associados com mensalidade em dia desde 5 de março de 2027. São 11 categorias, de miniaturas individuais a exércitos inteiros. O resultado combina 66% do voto dos presentes e 34% do painel de juízes. Até 2 peças por categoria; a mesma peça só pode ser inscrita em uma categoria.',
    membersOnly: true,
    generateCode: false,
    fields: [
      {
        key: 'categorias',
        label: 'Categorias',
        type: 'CHECKBOXES',
        options: Object.values(TROFEU_LABELS),
        required: true,
        helpText:
          'Pincel de Ouro: só para quem venceu mais de uma categoria no Parade anterior (Art. 24). Safra do Ano exige a assinatura de dois associados fora da diretoria (Art. 21). Novos Pintores depende de aprovação da diretoria (Art. 23).',
      },
      {
        key: 'descricao',
        label: 'Descreva cada peça inscrita, indicando a categoria',
        type: 'LONG_TEXT',
        required: true,
        helpText: 'Ex.: Melhor Miniatura: Capitão Space Marine / Melhor Exército: Orks, 45 modelos em 4 unidades',
      },
      { key: 'associado', label: 'Sou associado e manterei a mensalidade em dia desde 5 de março de 2027 até a premiação (Art. 12).', type: 'ACCEPT', required: true },
      { key: 'regulamento', label: 'Li e aceito o regulamento do Tropas Parade 2027.', type: 'ACCEPT', required: true },
      { key: 'autoria', label: 'As peças foram pintadas por mim e nunca foram inscritas em um Parade anterior.', type: 'ACCEPT', required: true },
    ],
  },
  {
    key: 'ABERTO',
    title: 'Parade Aberto',
    description:
      'Concurso aberto a qualquer pessoa, associada ou não. Duas categorias julgadas somente por júri: A1 para miniaturas individuais em escala 25–40 mm, e A2 para modelos maiores (montarias, monstros, veículos ou bustos). Taxa de R$ 50,00 para não associados, válida para as duas categorias; associados não pagam. Após a inscrição você recebe um código de 6 dígitos para a comprovação da pintura (Art. 38).',
    membersOnly: false,
    generateCode: true,
    opensAt: new Date('2027-02-01T03:00:00.000Z'), // 01/02/2027 00:00 (Brasília)
    feeAmount: 50,
    feeNote: 'Só para não associados, válida para as duas categorias (Art. 37). Associados não pagam.',
    fields: [
      { key: 'cidade', label: 'Cidade', type: 'SHORT_TEXT', required: true },
      { key: 'portfolio', label: 'Instagram ou portfólio', type: 'SHORT_TEXT', required: false },
      {
        key: 'categorias',
        label: 'Categorias',
        type: 'CHECKBOXES',
        options: Object.values(ABERTO_LABELS),
        required: true,
        helpText: 'A1: uma figura, escala 25–40 mm (base 60 mm, altura 100 mm). A2: peça única maior (base 300 mm, altura 400 mm).',
      },
      { key: 'regulamento', label: 'Li e aceito o regulamento do Tropas Parade 2027.', type: 'ACCEPT', required: true },
      {
        key: 'autoria',
        label: 'Declaro ser o autor da pintura. A peça não foi inscrita em Parade anterior nem premiada em outro concurso de pintura (Arts. 33 a 35 e 39).',
        type: 'ACCEPT',
        required: true,
      },
    ],
  },
];

export async function isParade2027Migrated(): Promise<boolean> {
  const event = await prisma.event.findUnique({ where: { slug: PARADE_2027_SLUG }, select: { id: true } });
  return Boolean(event);
}

export async function migrateParade2027(actor: AuditActor): Promise<{ eventId: string; created: boolean; copied: number; skipped: number }> {
  const existing = await prisma.event.findUnique({ where: { slug: PARADE_2027_SLUG }, select: { id: true } });
  if (existing) return { eventId: existing.id, created: false, copied: 0, skipped: 0 };

  const oldRegistrations = await prisma.paradeRegistration.findMany({
    where: { edition: '2027' },
    orderBy: { createdAt: 'asc' },
  });

  const result = await prisma.$transaction(async (tx) => {
    // Só um evento em destaque na Home por vez
    await tx.event.updateMany({ where: { highlightOnHome: true }, data: { highlightOnHome: false } });

    const event = await tx.event.create({
      data: {
        title: 'Tropas Parade 2027',
        slug: PARADE_2027_SLUG,
        description:
          'O Parade é a celebração anual do aniversário do Tropas Polares e a vitrine da pintura dos nossos associados. A edição de 2027 tem três partes: Mostra Tropas (exposição para associados), Troféus Tropas (concurso para associados) e Parade Aberto (concurso aberto ao público, julgado por júri).\n\nEntrega das peças: 04/06/2027, 15h, a 05/06/2027, 12h. Votação e julgamento: 05/06/2027, das 14h30 às 18h, seguidos da premiação.',
        date: new Date('2027-06-05'),
        time: '14:30',
        location: 'Sede do Tropas Polares - R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR',
        responsibleName: 'Diretoria Tropas Polares',
        published: true,
        featured: true,
        highlightOnHome: true,
        // Taxa só no Parade Aberto (definida na modalidade)
        isPaid: false,
        price: 0,
        feeNote: null,
        registrationEnabled: true,
        registrationOpensAt: new Date('2026-12-15T03:00:00.000Z'), // 15/12/2026 00:00 (Brasília)
        registrationClosesAt: new Date('2027-05-30T02:59:59.000Z'), // 29/05/2027 23:59 (Brasília)
        waitlistEnabled: true,
        showParticipants: false,
        regulationText: REGULATION_MD,
        regulationPdfUrl: '/docs/regulamento-parade-2027.pdf',
      },
    });

    // Modalidades e perguntas; guarda os ids para copiar as respostas antigas
    const trackIds: Record<string, string> = {};
    const fieldIds: Record<string, Record<string, string>> = {};
    let fieldOrder = 0;
    for (let i = 0; i < TRACKS.length; i++) {
      const spec = TRACKS[i]!;
      const track = await tx.eventTrack.create({
        data: {
          eventId: event.id,
          title: spec.title,
          description: spec.description,
          membersOnly: spec.membersOnly,
          generateCode: spec.generateCode,
          registrationOpensAt: spec.opensAt ?? null,
          feeAmount: spec.feeAmount ?? null,
          feeNote: spec.feeNote ?? null,
          sortOrder: i,
        },
      });
      trackIds[spec.key] = track.id;
      fieldIds[spec.key] = {};
      for (const f of spec.fields) {
        const field = await tx.eventFormField.create({
          data: {
            eventId: event.id,
            trackIds: [track.id],
            label: f.label,
            type: f.type,
            options: f.options ?? [],
            required: f.required,
            helpText: f.helpText ?? null,
            sortOrder: fieldOrder++,
          },
        });
        fieldIds[spec.key]![f.key] = field.id;
      }
    }

    // Copia as inscrições antigas
    let copied = 0;
    let skipped = 0;
    const seen = new Set<string>();
    for (const old of oldRegistrations) {
      const trackId = trackIds[old.modality]!;
      const key = `${trackId}:${old.email.toLowerCase()}`;
      if (seen.has(key)) {
        skipped++;
        continue;
      }
      seen.add(key);

      const ids = fieldIds[old.modality]!;
      const answers: Record<string, string | string[] | boolean> = {};
      if (old.modality === 'MOSTRA') {
        if (old.pieceCount) answers[ids.pecas!] = String(old.pieceCount);
        answers[ids.aceite!] = true;
      } else if (old.modality === 'TROFEUS') {
        answers[ids.categorias!] = old.categories.map((c) => TROFEU_LABELS[c] ?? c);
        if (old.piecesDescription) answers[ids.descricao!] = old.piecesDescription;
        answers[ids.associado!] = true;
        answers[ids.regulamento!] = true;
        answers[ids.autoria!] = true;
      } else {
        if (old.city) answers[ids.cidade!] = old.city;
        if (old.portfolio) answers[ids.portfolio!] = old.portfolio;
        answers[ids.categorias!] = old.categories.map((c) => ABERTO_LABELS[c] ?? c);
        answers[ids.regulamento!] = true;
        answers[ids.autoria!] = true;
      }

      const member = await tx.member.findFirst({
        where: { email: { equals: old.email, mode: 'insensitive' }, active: true },
        select: { id: true },
      });
      const status: RegistrationStatus = old.status === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED';

      await tx.eventRegistration.create({
        data: {
          eventId: event.id,
          trackId,
          memberId: member?.id ?? null,
          name: old.name,
          email: old.email.toLowerCase(),
          phone: old.whatsapp,
          status,
          answers: answers as Prisma.InputJsonValue,
          validationCode: old.validationCode,
          cancelledAt: status === 'CANCELLED' ? old.updatedAt : null,
          createdAt: old.createdAt,
        },
      });
      copied++;
    }

    return { eventId: event.id, copied, skipped };
  });

  await logAudit({
    actor,
    action: 'EVENT_CREATE',
    entity: 'Event',
    entityId: result.eventId,
    eventId: result.eventId,
    summary: `Parade 2027 migrado para Eventos: 3 modalidades, regulamento e ${result.copied} inscrição(ões) copiada(s)${result.skipped ? `, ${result.skipped} duplicada(s) ignorada(s)` : ''}`,
  });

  return { ...result, created: true };
}

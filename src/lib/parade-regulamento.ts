/**
 * Regulamento do Tropas Parade 2027 (Arts. 1º a 46).
 * Transcrito de public/docs/regulamento-parade-2027.pdf.
 * Ao revisar o regulamento, atualize este arquivo e o PDF juntos.
 */

export type RegArticle = {
  kind: 'art';
  num: number;
  /** Expressão em destaque no início do artigo (ex: "Peça inédita.") */
  lead?: string;
  text: string;
  /** Incisos, numerados automaticamente em romanos (I, II, III...) */
  items?: string[];
  /** Parágrafo adicional após o texto/incisos */
  after?: string;
  /** Cartões ilustrativos (Art. 1º) */
  cards?: { title: string; text: string }[];
};

export type RegTable = {
  kind: 'table';
  head: string[];
  rows: string[][];
};

export type RegBlock = RegArticle | RegTable;

export interface RegSection {
  title?: string;
  blocks: RegBlock[];
}

export interface RegChapter {
  numeral: string;
  title: string;
  sections: RegSection[];
}

export const REGULAMENTO_META = {
  org: 'Associação de Miniaturismo',
  title: 'Regulamento do Tropas Parade 2027',
  subtitle: 'Sábado, 5 de junho de 2027 · Sede do Tropas Polares, Curitiba',
  intro:
    'Inscrições: categorias dos associados abertas de 15 de dezembro de 2026 a 29 de maio de 2027. Parade Aberto, para o público em geral, de 1º de fevereiro a 29 de maio de 2027. Todas as inscrições são feitas pelo site tropaspolares.com.br.',
  footerLine: 'Tropas Polares Associação de Miniaturismo · Curitiba, dezembro de 2026',
  footerHelp:
    'Dúvidas sobre categorias ou inscrições: fale com a diretoria pelo site tropaspolares.com.br.',
} as const;

export const REGULAMENTO: RegChapter[] = [
  {
    numeral: 'I',
    title: 'Disposições gerais',
    sections: [
      {
        blocks: [
          {
            kind: 'art',
            num: 1,
            text: 'O Tropas Parade é a celebração anual do aniversário do Tropas Polares e a vitrine da pintura de seus associados. A edição de 2027 tem três partes, cada uma com regras próprias:',
            cards: [
              {
                title: 'Mostra Tropas',
                text: 'Exposição não competitiva, exclusiva para associados.',
              },
              {
                title: 'Troféus Tropas',
                text: 'Concurso exclusivo para associados, com voto dos presentes e painel de juízes.',
              },
              {
                title: 'Parade Aberto',
                text: 'Concurso aberto a qualquer pessoa, julgado somente por júri.',
              },
            ],
          },
          { kind: 'art', num: 2, text: 'O calendário do Parade 2027 é o seguinte:' },
          {
            kind: 'table',
            head: ['Data', 'Etapa'],
            rows: [
              ['15/12/2026', 'Abertura das inscrições da Mostra Tropas e dos Troféus Tropas'],
              ['01/02/2027', 'Abertura das inscrições do Parade Aberto'],
              ['05/03/2027', 'Data-limite de associação para competir nos Troféus Tropas'],
              ['29/05/2027 (sábado)', 'Encerramento de todas as inscrições'],
              ['04/06/2027, 15h, a 05/06/2027, 12h', 'Entrega das peças na sede'],
              ['05/06/2027, 14h30 às 18h', 'Votação e julgamento'],
              ['05/06/2027, após a votação', 'Premiação; em seguida, retirada das peças'],
            ],
          },
          {
            kind: 'art',
            num: 3,
            text: 'As inscrições de todas as partes do Parade são feitas exclusivamente pelo site tropaspolares.com.br.',
          },
          {
            kind: 'art',
            num: 4,
            text: 'Em todo o Parade, julga-se a pintura. A montagem, a conversão e a impressão 3D das peças podem ter sido feitas por qualquer pessoa. Miniaturas impressas em 3D, de qualquer fabricante ou de autoria própria, são aceitas. As peças não precisam seguir regras de nenhum jogo.',
          },
          {
            kind: 'art',
            num: 5,
            text: 'É proibido expor, em qualquer parte do Parade, inclusive na Mostra Tropas, peças pintadas por pessoa diferente do inscrito. A única exceção são as categorias Melhor Exército e Gathering of Might, desde que, cumulativamente:',
            items: [
              'as peças pintadas por terceiros somem menos de 1/10 (um décimo) dos modelos do exército; e',
              'essas peças estejam identificadas, com o nome do outro pintor no cartão da inscrição.',
            ],
          },
          {
            kind: 'art',
            num: 6,
            text: 'Ao se inscrever, o participante autoriza o Tropas Polares a usar fotografias de suas peças, com o devido crédito, em redes sociais e materiais de divulgação.',
          },
          {
            kind: 'art',
            num: 7,
            text: 'O clube zela pelas peças sob sua guarda, mas não se responsabiliza por danos ocorridos no transporte ou no manuseio pelo próprio participante.',
          },
          {
            kind: 'art',
            num: 8,
            text: 'Casos não previstos neste regulamento são decididos pela diretoria do Tropas Polares.',
          },
        ],
      },
    ],
  },
  {
    numeral: 'II',
    title: 'Mostra Tropas',
    sections: [
      {
        blocks: [
          {
            kind: 'art',
            num: 9,
            text: 'A Mostra Tropas é uma exposição não competitiva. Todo associado é convidado a expor ao menos uma peça pintada por ele, nova ou antiga, já exposta ou não.',
          },
          {
            kind: 'art',
            num: 10,
            text: 'Não há julgamento nem classificação na Mostra. Cada participante recebe certificado e tem direito a sessão no estúdio fotográfico do evento.',
          },
          {
            kind: 'art',
            num: 11,
            text: 'A inscrição na Mostra é feita pelo site, até o dia da entrega, com formulário simples (nome e número de peças), apenas para o planejamento do espaço.',
          },
        ],
      },
    ],
  },
  {
    numeral: 'III',
    title: 'Troféus Tropas',
    sections: [
      {
        title: 'Seção I · Participação',
        blocks: [
          {
            kind: 'art',
            num: 12,
            text: 'Podem competir nos Troféus Tropas os associados do Tropas Polares com mensalidade em dia desde, no mínimo, 5 de março de 2027 até a premiação. Não associados não participam desta parte; para eles existe o Parade Aberto (Capítulo IV).',
          },
        ],
      },
      {
        title: 'Seção II · Regras para as peças',
        blocks: [
          {
            kind: 'art',
            num: 13,
            text: 'A peça deve ter sido pintada pelo próprio associado, observado o art. 5º. Peças que o associado pintou por encomenda para terceiros são aceitas, se o dono autorizar a exposição.',
          },
          {
            kind: 'art',
            num: 14,
            lead: 'Peça inédita.',
            text: 'A peça não pode ter sido inscrita em nenhuma edição anterior do Parade, em nenhuma categoria. Não importa quando foi pintada, e nenhuma categoria dos Troféus Tropas exige foto da peça no primer nem código de validação.',
            after:
              'Parágrafo único. Na categoria Melhor Exército, um exército já inscrito em Parade anterior pode voltar a competir se tiver recebido, desde o último Parade, pelo menos três unidades novas de múltiplos modelos.',
          },
          {
            kind: 'art',
            num: 15,
            text: 'Cada associado pode inscrever até duas peças por categoria, e a mesma peça só pode ser inscrita em uma categoria.',
          },
          {
            kind: 'art',
            num: 16,
            text: 'Ninguém pode se inscrever em categoria na qual já tenha conquistado o 1º lugar em edição anterior, considerada a categoria equivalente dos regulamentos de 2026.',
          },
          {
            kind: 'art',
            num: 17,
            text: 'Em caso de dúvida sobre a categoria adequada, a organização decide e pode transferir a peça de categoria.',
          },
        ],
      },
      {
        title: 'Seção III · Categorias',
        blocks: [
          {
            kind: 'art',
            num: 18,
            text: 'As categorias dos Troféus Tropas são as seguintes. Salvo indicação em contrário, a escala é de 25 mm a 40 mm, e as medidas de base (diâmetro) e de altura total são máximas.',
          },
          {
            kind: 'table',
            head: ['Categoria', 'O que entra', 'Base', 'Altura'],
            rows: [
              ['Melhor Miniatura', 'Uma figura de infantaria', '60 mm', '100 mm'],
              [
                'Melhor Modelo Heroico',
                'Figura de médio porte, em base cênica elevada ou montada em animal ou veículo pequeno',
                '80 mm',
                '150 mm',
              ],
              [
                'Melhor Modelo Épico',
                'Veículo, máquina de guerra, monstro ou montaria de grande porte (escala de 25 mm a 100 mm)',
                '300 mm',
                '400 mm',
              ],
              ['Melhor Esquadrão', 'De 3 a 20 modelos individuais', '80 mm cada', '150 mm'],
              [
                'Melhor Exército',
                'De 21 a 100 modelos individuais, em pelo menos 3 unidades',
                'Livre',
                'Livre',
              ],
              ['Gathering of Might', '101 modelos individuais ou mais', 'Livre', 'Livre'],
              [
                'Melhor Diorama ou Vinheta',
                'Uma ou mais figuras numa cena que conta uma história',
                '300 × 300 mm',
                '400 mm',
              ],
              [
                'Safra do Ano',
                'Conjunto de no mínimo 5 peças pintadas desde o Parade 2026',
                'Área de 60 × 40 cm',
                'Livre',
              ],
              [
                'Coleção do Associado',
                'Conjunto de no mínimo 5 peças inéditas, de qualquer época',
                'Área de 60 × 40 cm',
                'Livre',
              ],
              [
                'Novos Pintores',
                'Uma peça única, de associado iniciante aprovado pela diretoria',
                'Livre',
                'Livre',
              ],
              [
                'Pincel de Ouro',
                'Qualquer peça única ou diorama, de qualquer tamanho e escala',
                'Livre',
                'Livre',
              ],
            ],
          },
          {
            kind: 'art',
            num: 19,
            text: 'Nas categorias de modelos individuais, a base pode ser decorada, mas não pode chamar mais atenção do que o próprio modelo. Nas categorias Melhor Esquadrão, Melhor Exército e Gathering of Might, as figuras devem estar em bases individuais; não são aceitos dioramas com bases encaixadas nem modelos colados entre si.',
          },
        ],
      },
      {
        title: 'Seção IV · Regras especiais',
        blocks: [
          {
            kind: 'art',
            num: 20,
            text: 'As categorias Safra do Ano e Coleção do Associado seguem as seguintes regras comuns:',
            items: [
              'o conjunto pode misturar tipos e escalas, como infantaria, veículos, monstros, bustos e dioramas;',
              'o conjunto deve ter no mínimo 5 peças, sem máximo, e caber inteiramente numa área de 60 × 40 cm, com altura livre; o associado pode usar displays em níveis dentro dessa área;',
              'cada associado pode fazer uma inscrição em cada uma das duas categorias;',
              'uma peça só pode estar em uma das duas categorias, e em nenhuma outra categoria competitiva;',
              'o voto considera o conjunto: qualidade geral, coerência, volume e apresentação; cada conjunto é exposto com um cartão indicando o número de peças.',
            ],
          },
          {
            kind: 'art',
            num: 21,
            lead: 'Safra do Ano.',
            text: 'Aceita somente peças pintadas desde o Parade 2026 (6 de junho de 2026). Dois associados que não façam parte da diretoria assinam a ficha de inscrição, confirmando que acompanharam a pintura.',
          },
          {
            kind: 'art',
            num: 22,
            lead: 'Coleção do Associado.',
            text: 'Aceita peças inéditas, pintadas pelo associado em qualquer época, sem regra de data.',
          },
          {
            kind: 'art',
            num: 23,
            lead: 'Novos Pintores.',
            text: 'Destina-se a associados que começaram a pintar depois do Parade 2026 (6 de junho de 2026).',
            items: [
              'Toda inscrição depende de aprovação da diretoria, que pode pedir fotos de trabalhos anteriores e responde em até 7 dias.',
              'Quem compete em Novos Pintores pode competir também em todas as outras categorias.',
            ],
          },
          {
            kind: 'art',
            num: 24,
            lead: 'Pincel de Ouro.',
            text: 'Reservado a quem venceu mais de uma categoria no Parade anterior, como já previa a categoria Golden Brush do regulamento de 2026. Quem se qualifica pode competir também nas demais categorias, exceto naquelas em que já venceu.',
          },
        ],
      },
      {
        title: 'Seção V · Julgamento',
        blocks: [
          {
            kind: 'art',
            num: 25,
            text: 'A votação ocorre em 5 de junho de 2027, das 14h30 às 18h. Cada pessoa presente, associada ou não, escolhe seus três modelos preferidos em cada categoria (1º, 2º e 3º lugares).',
          },
          {
            kind: 'art',
            num: 26,
            text: 'O resultado de cada categoria é composto por 66% do voto dos presentes e 34% da escolha do painel de juízes.',
            items: [
              'O painel tem de 3 a 5 juízes, escolhidos pela diretoria entre membros do Pincel de Ouro e vencedores de edições anteriores.',
              'Na categoria Pincel de Ouro, o resultado é 100% do painel, formado por juízes que não estejam competindo nela.',
            ],
          },
          {
            kind: 'art',
            num: 27,
            text: 'Ninguém vota nem julga em categoria na qual esteja inscrito.',
          },
          {
            kind: 'art',
            num: 28,
            text: 'Em caso de empate, vence o modelo com mais votos de 1º lugar; persistindo o empate, o com mais votos de 2º lugar e, depois, de 3º lugar. Se o empate continuar, decide a colocação dada pelo painel de juízes, que pode, se necessário, emitir voto unificado.',
          },
        ],
      },
      {
        title: 'Seção VI · Premiação',
        blocks: [
          {
            kind: 'art',
            num: 29,
            text: 'A premiação de cada categoria depende do número de inscritos:',
          },
          {
            kind: 'table',
            head: ['Inscritos na categoria', 'Prêmio'],
            rows: [
              ['7 ou mais', 'Troféus de 1º, 2º e 3º lugar'],
              ['3 a 6', 'Troféu de 1º lugar e certificados de 2º e 3º lugar'],
              ['1 ou 2', 'Certificado de vencedor'],
            ],
          },
          {
            kind: 'art',
            num: 30,
            text: 'Os vencedores mantêm o título por um ano. Quem vencer mais de uma categoria pode disputar o Pincel de Ouro na edição seguinte.',
          },
        ],
      },
    ],
  },
  {
    numeral: 'IV',
    title: 'Parade Aberto',
    sections: [
      {
        title: 'Seção I · Participação',
        blocks: [
          {
            kind: 'art',
            num: 31,
            text: 'O Parade Aberto é aberto a qualquer pessoa, associada ou não, incluindo membros do Pincel de Ouro. Os juízes do Parade Aberto não podem se inscrever nele.',
          },
        ],
      },
      {
        title: 'Seção II · Categorias',
        blocks: [
          {
            kind: 'art',
            num: 32,
            text: 'O Parade Aberto tem duas categorias. Não há categorias de múltiplos modelos nem de diorama no Parade Aberto.',
          },
          {
            kind: 'table',
            head: ['Categoria', 'O que entra', 'Base', 'Altura'],
            rows: [
              ['A1 — Miniatura Individual', 'Uma figura, escala de 25 mm a 40 mm', '60 mm', '100 mm'],
              [
                'A2 — Modelo Grande',
                'Uma peça única maior que as da A1 (figura montada, monstro, veículo ou busto)',
                '300 mm',
                '400 mm',
              ],
            ],
          },
        ],
      },
      {
        title: 'Seção III · Regras para as peças',
        blocks: [
          {
            kind: 'art',
            num: 33,
            text: 'A peça deve ter sido pintada integralmente pelo inscrito, observado o art. 4º.',
          },
          {
            kind: 'art',
            num: 34,
            text: 'A peça não pode ter sido inscrita em Parade anterior nem premiada (1º a 3º lugar, ouro, prata ou bronze) em outro concurso de pintura.',
          },
          {
            kind: 'art',
            num: 35,
            text: 'É permitida uma inscrição por pessoa em cada categoria.',
          },
        ],
      },
      {
        title: 'Seção IV · Inscrição e comprovação',
        blocks: [
          {
            kind: 'art',
            num: 36,
            text: 'A inscrição é feita pelo site tropaspolares.com.br, de 1º de fevereiro a 29 de maio de 2027, com nome completo, telefone e, se houver, Instagram ou portfólio.',
          },
          {
            kind: 'art',
            num: 37,
            text: 'A taxa de inscrição é de R$ 50,00 para não associados, válida para as duas categorias. Associados não pagam.',
          },
          {
            kind: 'art',
            num: 38,
            text: 'Após a inscrição, a organização envia um código de 6 dígitos. O inscrito deve enviar, por WhatsApp ou e-mail, ao menos duas fotos da peça com o código escrito em papel ao lado: uma com a pintura em andamento e outra da peça pronta.',
          },
          {
            kind: 'art',
            num: 39,
            text: 'Ao se inscrever, o participante declara ser o autor da pintura. Se a organização comprovar o contrário, a peça é desclassificada e o prêmio deve ser devolvido.',
          },
          {
            kind: 'art',
            num: 40,
            text: 'A entrega das peças é presencial, pelo inscrito ou por um representante, nos horários previstos no art. 2º.',
          },
        ],
      },
      {
        title: 'Seção V · Julgamento',
        blocks: [
          {
            kind: 'art',
            num: 41,
            text: 'O Parade Aberto é julgado por um painel de 3 a 5 juízes, convidados pela diretoria entre profissionais da pintura de miniaturas e pintores premiados em eventos reconhecidos. Não há voto popular.',
          },
          {
            kind: 'art',
            num: 42,
            text: 'Cada peça é avaliada pelo próprio nível, e não em comparação com as demais. São critérios: técnica de pintura, com peso maior; leitura e composição; criatividade e dificuldade; e apresentação.',
          },
          {
            kind: 'art',
            num: 43,
            text: 'Os juízes avaliam as peças de forma anônima, sem saber quem as pintou, e decidem em conjunto. As decisões do painel são finais.',
          },
        ],
      },
      {
        title: 'Seção VI · Premiação',
        blocks: [
          {
            kind: 'art',
            num: 44,
            text: 'Cada peça pode receber pin de ouro, prata, bronze ou menção honrosa, sem número fixo por categoria. Pode haver vários de cada nível, ou nenhum.',
          },
          {
            kind: 'art',
            num: 45,
            text: 'Em cada categoria A1 e A2, o painel escolhe a melhor entre as peças que receberam ouro, e ela recebe troféu.',
          },
          {
            kind: 'art',
            num: 46,
            text: 'Todos os inscritos podem levar sua peça ao estúdio fotográfico do evento.',
          },
        ],
      },
    ],
  },
];

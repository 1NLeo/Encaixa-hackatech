// Base de conhecimento do Cacá (RAG). Trechos curtos, com id citável.
export type Trecho = { id: string; titulo: string; texto: string }

export const baseEncaixa: Trecho[] = [
  {
    id: 'EC141',
    titulo: 'EC 141/2026: fim da escala 6x1',
    texto:
      'A EC 141/2026 acaba com a escala 6x1. A jornada máxima passa a 42 h semanais a partir de 16/12/2026 e a 40 h a partir de 16/12/2027, com duas folgas por semana (5x2). Na demonstração, o limite é de 8 h por dia.',
  },
  {
    id: 'RN01',
    titulo: 'Cobertura por função',
    texto:
      'Cada dia, faixa e função tem mínimo e meta de pessoas. O déficit aparece separado em h-pessoa: com mínimo 2 e meta 3 das 12h às 14h e só 1 atendente, faltam 2 h-pessoa para o mínimo e 4 para a meta, sem somar. Lacuna é faixa abaixo do mínimo.',
  },
  {
    id: 'RN01.1',
    titulo: 'Uma função por vez',
    texto:
      'Uma pessoa conta em uma função por vez, só quando está presente, disponível e habilitada para a função.',
  },
  {
    id: 'RN02',
    titulo: 'Elegibilidade',
    texto:
      'Só valem alocações compatíveis com função, jornada, descansos e regras vigentes. Um conflito bloqueia a aprovação da escala.',
  },
  {
    id: 'RN03',
    titulo: 'Indisponibilidade e preferência',
    texto:
      'Indisponibilidade e ajuste acordado limitam a escala; preferência só orienta. O Encaixa nunca pede laudo nem motivo de saúde.',
  },
  {
    id: 'RN04',
    titulo: 'Comparação de cenários',
    texto:
      'As alternativas (referência, reorganizar a equipe, contratar) são comparadas sob as mesmas premissas: quem cobre o pico, o que mudou, quantas pessoas foram afetadas e a diferença em reais.',
  },
  {
    id: 'RN05',
    titulo: 'Distribuição de turnos',
    texto:
      'O Encaixa detecta concentração de fechamentos e de fins de semana na mesma pessoa, para distribuir de forma justa.',
  },
  {
    id: 'RN06',
    titulo: 'Simulação privada',
    texto:
      'A simulação é privada para o gestor. Só a aprovação publica a escala e avisa as pessoas afetadas, por exemplo pelo WhatsApp.',
  },
  {
    id: 'RN07',
    titulo: 'Impacto financeiro',
    texto:
      'O impacto financeiro é semanal por cenário, sem dupla contagem: horas vezes custo por hora, com horas extras separadas. A diferença é sempre em relação à referência.',
  },
  {
    id: 'RN08',
    titulo: 'Viabilidade',
    texto:
      'Um cenário é viável quando cobre o mínimo e, se possível, a meta, sem lacunas e dentro do orçamento. Custo incompleto deixa a conclusão pendente.',
  },
  {
    id: 'RN09',
    titulo: 'Equipe consulta e pede revisão',
    texto:
      'Cada pessoa consulta a própria escala em Minha Jornada, vê o que mudou e pode pedir revisão sem revelar condição médica.',
  },
  {
    id: 'RN10',
    titulo: 'Impacto na equipe',
    texto:
      'O impacto na equipe conta pessoas afetadas, turnos alterados e preferências atendidas. Duas entradas alteradas da mesma pessoa contam como 1 pessoa afetada e 2 turnos alterados.',
  },
  {
    id: 'PRINC',
    titulo: 'Princípios do Encaixa',
    texto:
      'Manter a equipe atual e evitar demissões, porque falta mão de obra qualificada. As decisões de pessoal ficam com a empresa. LGPD: cada pessoa vê só o que é seu e nenhum diagnóstico é guardado.',
  },
]

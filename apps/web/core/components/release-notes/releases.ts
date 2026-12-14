/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// Pespo: notas de versão do Pespo Hub, da mais nova para a mais antiga. O botão da versão no rodapé
// da barra lateral mostra a primeira. O texto é conteúdo (como um post), então fica só em português;
// os rótulos da página passam pelo i18n.
//
// Ao publicar uma versão nova: acrescentar uma entrada no topo, com a data do deploy.

export type TPespoRelease = {
  version: string;
  /** Data do deploy, "AAAA-MM-DD". */
  date: string;
  summary: string;
  features: string[];
  fixes: string[];
};

export const PESPO_RELEASES: TPespoRelease[] = [
  {
    version: "1.11",
    date: "2026-12-14",
    summary:
      "As Visualizações do espaço de trabalho ganham kanban, calendário e gantt, com os itens de todos os projetos. E os ciclos de um projeto agora podem acontecer ao mesmo tempo.",
    features: [
      "Ciclos simultâneos: um projeto pode ter mais de um ciclo no mesmo período. Não há mais aviso de datas sobrepostas, e a seção Ciclo ativo mostra todos os ciclos em andamento.",
      "Visualizações: escolha entre kanban, calendário, planilha e gantt no topo da tela. Nas visões salvas, o formato escolhido ao criar ou editar vale para todos.",
      "Kanban com itens de vários projetos, agrupado por grupo de estado, projeto, prioridade ou responsável. Arrastar o cartão muda o item no projeto dele.",
      "No kanban, no calendário e no gantt das Visualizações, cada item mostra de qual projeto é.",
      '"Seu trabalho": dá para arrastar o cartão entre os grupos de estado.',
    ],
    fixes: [
      "Calendário: arrastar um item para outro dia muda a data mesmo depois de a prévia do item abrir (antes o item voltava para o lugar).",
      "Calendário no celular: os itens do dia não aparecem mais duas vezes.",
      "Arquivar um item pela planilha das Visualizações funciona (antes não acontecia nada).",
    ],
  },
  {
    version: "1.10",
    date: "2026-12-09",
    summary:
      "Ciclos e módulos ligados, gantt mais claro com subitens e checklist, item de trabalho mais enxuto, filtros com atalhos e calendário com mais detalhes.",
    features: [
      'Módulos passam a ficar dentro de um ciclo: o módulo herda as datas do ciclo, aparece dentro da página do ciclo e, na lista de módulos, agrupado por ciclo. No fim do ciclo, uma tela pede o destino de cada módulo aberto (mover, manter ou concluir). Módulos antigos ficam "sem ciclo" até alguém escolher um.',
      'Gantt: subitens abaixo do item-pai (recolhíveis), itens de checklist com data como marcadores, "Colorir por" (estado, prioridade, projeto, responsável, ciclo, módulo, etiqueta), linha de hoje, barra preenchida pelo progresso e contorno vermelho nos atrasados.',
      'Gantt também em "Seu trabalho" (atribuídos, criados e inscritos).',
      "Item de trabalho mais enxuto: estado, responsáveis, prioridade, datas e etiquetas ficam em chips logo abaixo do título.",
      'Filtros com atalhos: "Meus itens", "Atrasados" e "Vencem esta semana", mais "Limpar tudo".',
      "Lista com hierarquia: subitens aparecem sob o item-pai, e o que você abre ou fecha fica guardado.",
      "Calendário: avatares nos cartões, modo Compacto ou Detalhado e itens de checklist com data no dia certo.",
      "Datas digitáveis (dd/mm/aaaa) nos seletores de data.",
    ],
    fixes: [
      "Anotações da página inicial: texto legível no modo escuro e nas notas coloridas.",
      "Seletor de data: menus de mês e ano com as cores do tema.",
      'Datas em português no seletor de data e no filtro por intervalo de datas (antes apareciam "December" e "Dec 10 - 16").',
    ],
  },
  {
    version: "1.9",
    date: "2026-11-02",
    summary:
      "Hub mais fácil de usar no celular, textos mais diretos nas telas vazias e a base para a nova identidade visual.",
    features: [
      "No celular, uma barra embaixo da tela leva a Início, Projetos, Avisos, Relatórios e Mais.",
      "Telas vazias (projeto sem itens, ciclos, rascunhos, busca sem resultado) com textos curtos que dizem o próximo passo.",
      "Preparação da 2.0: cores, espaçamento, movimento e tamanho de texto do Hub passam a ser controlados num lugar só. Nada muda na tela por enquanto.",
    ],
    fixes: [
      "Celular: a tela usa a altura real do visor, e o rodapé não some atrás da barra do navegador.",
      "Celular: arrastar a tela não recarrega a página no meio do gesto, e o iPhone não amplia ao tocar num campo.",
      "iPhone: a navegação não fica atrás da barra do sistema.",
    ],
  },
  {
    version: "1.8",
    date: "2026-11-02",
    summary:
      "O Acervo (arquivos.pespo.com.br) dentro do Hub: pasta por cliente e por peça, link para o cliente mandar o material bruto e link de entrega.",
    features: [
      "Cada projeto ganha uma pasta no Acervo assim que é criado, e cada peça, uma subpasta com Recebido (o que o cliente manda) e Entrega (o que vai para o cliente).",
      '"Arquivos" nos botões do item: gerar e copiar o link para receber material (só envio: quem tem o link manda arquivos, mas não vê nem baixa nada) ou o link de entrega (só leitura), e abrir a pasta da peça no Arquivos.',
      "Os links valem 30 dias. Em Arquivos da peça dá para copiar, renovar, mudar a validade ou revogar.",
      '"Arquivos da peça" no item mostra os links e o que já chegou em Recebido e está em Entrega, com tamanho e data.',
      'O cliente vê os links ativos na peça e tem o botão "Enviar material", que abre a página de envio do Acervo, mesmo sem link gerado antes.',
      "Quando chega material novo em Recebido, a equipe recebe um aviso no item (só para a equipe) e uma notificação no Hub, para os responsáveis e quem segue o item.",
      "Configurações do projeto › Acervo: abrir a pasta do projeto, criar se ainda não existir ou escolher outra pasta do Acervo.",
    ],
    fixes: [],
  },
  {
    version: "1.7",
    date: "2026-11-01",
    summary:
      "Tempo gasto por peça, reuniões gravadas e transcritas no item, o cliente pedindo reunião pelo Hub e o Google como parte do sistema.",
    features: [
      "Tempo gasto por peça: cronômetro no item (Propriedades › Tempo), com o tempo correndo na barra do topo. Cada pessoa tem um cronômetro só: ao iniciar em outro item, o Hub pergunta antes de parar o que está correndo.",
      "Lançar tempo à mão (duração, dia e observação) e corrigir ou apagar os próprios lançamentos. O total aparece no item e nos cards da lista e do quadro.",
      "Um cronômetro esquecido para sozinho depois de 12 horas.",
      "Relatórios (barra lateral), com três abas. Horas: por pessoa, por projeto e por item, no período escolhido, com exportação em CSV (admins veem a equipe toda; os outros membros, as próprias horas). Mês do cliente: peças pedidas e entregues, no prazo, refações, aprovações, reuniões e atas, horas e o saldo do contrato, com Imprimir / PDF para mandar ao cliente. Carga da equipe: itens abertos, atrasados, vencendo na semana, subtarefas e horas de cada pessoa.",
      'Calendário editorial: no Calendário, filtre por cliente e por "Só peças"; o cartão mostra a categoria (Post, Reels, Artigo, Anúncio).',
      'Por projeto, a opção "Mostrar o tempo aos clientes" (Configurações do projeto › Tempo gasto): o cliente vê só o total de cada peça, sem quem trabalhou nem os lançamentos.',
      "Conta Google num consentimento só: agenda e Drive conectados juntos em Configurações › Perfil › Google, e desconectados juntos.",
      "Conectar de onde estiver: ao agendar uma reunião, anexar do Drive ou abrir o calendário sem a conta conectada, o Hub oferece conectar ali mesmo, numa janela, sem sair da página.",
      '"Anexar" num menu só: do computador, do Google Drive (vinculado ou como cópia no Hub) ou um Google Docs, Planilha ou Apresentação novo, que já nasce com o nome do item, vinculado, e abre numa aba nova.',
      'Os arquivos do Drive aparecem dentro de "Anexos", junto com os outros.',
      "Pasta do projeto no Drive (Configurações do projeto › Google Drive): os documentos novos vão para ela. Dá para escolher uma pasta ou criar uma com o nome do projeto.",
      'A próxima reunião do item aparece nas propriedades, com o botão "Entrar" quando tem Google Meet.',
      'Gravar a reunião pelo Hub: "Gravar" na reunião do item grava o áudio da aba do Meet e o seu microfone, no Chrome ou no Edge. O indicador fica no topo enquanto grava, e dá para navegar no Hub sem parar a gravação. "Gravar reunião", na barra do item, grava também o que não foi marcado pelo Hub (uma ligação, o Meet de outra pessoa).',
      "A transcrição chega sozinha no item, com o que você falou separado do que os outros falaram, busca e o áudio para ouvir de qualquer ponto.",
      "Ata da reunião: resumo, pauta, decisões, próximos passos e pendências. Os próximos passos viram subtarefas com responsável e prazo, e a ata é publicada no item só para a equipe ou também para o cliente.",
      "Solicitar reunião: o cliente escolhe, dentro do item, um horário em que a equipe está livre, e o Hub marca no Google Calendar com Meet. Liga em Configurações do projeto › Reuniões, onde ficam quem atende, os dias, o horário e a duração.",
      "Todo convite de reunião criado pelo Hub avisa que ela pode ser gravada e transcrita para gerar a ata.",
      'Aprovação de peças no próprio Hub: enquanto a peça estiver bloqueada por algo aberto (como a reunião de aprovação), ela não vai para "Aprovada - Pronta pra Ativar", e o Hub diz na hora o que falta concluir. Antes, a peça mudava e voltava uns segundos depois.',
      'Cada aprovação fica registrada (quem, quando, se foi o cliente ou a equipe), pelo botão "Aprovar peça" da revisão ou pela mudança de estado.',
      'Quando o cliente aprova por fora (WhatsApp, e-mail, reunião), a equipe registra em "Aprovar em nome do cliente", na revisão da peça. Fica registrado quem lançou e por onde veio, e o relatório do mês conta como aprovação do cliente.',
      "Avisos ao cliente por e-mail: quando a peça é entregue, quando a refação que ele pediu fica pronta e 14 dias antes do fim do contrato. Liga e desliga em Configurações do projeto › Peças.",
      "Clientes dentro do Hub (Configurações do espaço de trabalho › Clientes): novo cliente a partir de um modelo de projeto, com o contrato e a equipe; renovar o contrato somando o saldo; e liberar ou tirar o acesso de cada pessoa do cliente.",
      'O cliente entra no Hub com o e-mail cadastrado, por um código enviado por e-mail ou pela conta Google, e recebe o aviso "Seu acesso ao Pespo Hub".',
      "Configurações do projeto › Contrato: o contrato do cliente, as peças contratadas, o aviso de vencimento e o histórico, para consulta.",
      "O aviso de contrato vencendo (14 dias antes) agora é do próprio Hub: cria o item no projeto e avisa o cliente.",
      'Funções e apps da equipe (Configurações do espaço de trabalho › Equipe): cada função vê alguns apps da Pespo, e o atalho "Apps da Pespo", no topo, mostra a cada pessoa os apps das suas funções.',
    ],
    fixes: ["O seletor do Google Drive refazia a busca sem parar enquanto estava aberto."],
  },
  {
    version: "1.6",
    date: "2026-10-30",
    summary: "Revisão de vídeo e imagem dentro do item: o que o Clapshot fazia, agora no Pespo Hub.",
    features: [
      "Revisão da peça, no lugar da Marcação da Peça: cada imagem ou vídeo anexado vira uma versão (v1, v2…), e os comentários ficam presos à versão.",
      "No vídeo: comentário no segundo exato, com marcadores na linha do tempo. Também quadro a quadro, velocidade, repetir um trecho e tela cheia, com atalhos de teclado.",
      "Desenho por cima do quadro ou da imagem: caneta, seta e retângulo, em cinco cores. Clicar no comentário leva ao momento e mostra o desenho.",
      'Respostas nos comentários e "Marcar como resolvido", com a opção de esconder os resolvidos.',
      "Aprovar e pedir refação valem por versão: uma versão nova volta a pedir aprovação.",
      'O botão "Ampliar" abre a revisão em tela grande, com a peça de um lado e os comentários do outro.',
      "Dá para enviar a versão nova direto da revisão. Os comentários continuam aparecendo na atividade do item e avisando quem segue o item.",
      "Vídeos de até 5 GB nos anexos (os outros arquivos seguem no limite de antes).",
      "Conversão automática: um vídeo que não abre no navegador (ProRes, HEVC, AVI…) ou pesado demais ganha uma cópia em MP4 que toca em qualquer navegador. O original continua nos anexos para baixar.",
      "Capa no player e prévia do quadro ao passar o mouse na linha do tempo.",
      'O Clapshot foi desligado: o comando "/clapshot" saiu do editor, e os blocos antigos viraram um aviso.',
    ],
    fixes: [
      "A Marcação da Peça olhava só o anexo mais recente e, depois da primeira aprovação, não deixava aprovar de novo.",
    ],
  },
  {
    version: "1.5.1",
    date: "2026-10-29",
    summary: "Estado nas subtarefas, Peças como funcionalidade do projeto e propriedades e checklists que recolhem.",
    features: [
      "Subtarefas com estado: escolha um estado do fluxo do projeto na linha da subtarefa. Um estado de concluído marca a subtarefa, e marcar o quadradinho leva ao estado de concluído. Escolher de novo o estado atual tira o estado.",
      "Peças virou uma funcionalidade do projeto, como Ciclos e Páginas: dá para desligar a aba em Configurações do projeto › Funcionalidades › Peças.",
      "No painel lateral e no modal, a seção Propriedades recolhe pela seta ao lado do título.",
      "Na página cheia do item e no painel em tela cheia, um botão no cabeçalho esconde ou mostra a coluna de propriedades.",
      "Cada checklist com nome pode ser recolhida pela seta ao lado do nome.",
      "O navegador lembra o que ficou recolhido ou escondido.",
    ],
    fixes: [
      'Partes que ainda estavam em inglês agora aparecem em português: o editor de texto (menu "/", formatação, cores, tabelas e imagens), o seletor de emoji e ícone (com busca em português), a confirmação de excluir item, filtros, notificações, histórico, análises e várias mensagens.',
      "Os ícones no fim da linha da subtarefa (responsável, prazo, transformar em item, adicionar e excluir) ficavam desalinhados.",
      '"Data de vencimento" e outros rótulos longos das propriedades cobriam o campo ao lado.',
      'No painel lateral, mexer no "Repetir", confirmar a exclusão de uma checklist ou usar "Transformar em subtarefa" e "Salvar como modelo" fechava o item.',
    ],
  },
  {
    version: "1.5",
    date: "2026-10-23",
    summary:
      "Modelos, itens recorrentes, várias checklists e capas nos cards, um calendário novo e o painel de peças do cliente dentro do Pespo Hub.",
    features: [
      "Modelos: salve um item de trabalho, módulo, ciclo, página ou projeto como modelo e crie outros a partir dele, com subtarefas e sub-itens.",
      "Copiar um item de trabalho agora leva junto as subtarefas e os sub-itens, com as sublistas.",
      "Uma subtarefa pode virar item de trabalho (sub-item ou item solto), levando as sublinhas, o responsável e o prazo.",
      "O caminho inverso: um item de trabalho vira subtarefa de outro item (o pai, por padrão), com o checklist dele como sublinhas.",
      'Várias checklists com nome no mesmo item (ex.: "Aprovação", "Entrega"), além das Subtarefas, com progresso por lista.',
      "Capa no card do quadro: a primeira imagem anexada vira a capa, e dá para trocar ou tirar pelos anexos.",
      "Itens recorrentes: diário, semanal (com os dias), mensal ou anual. Em cada data nasce uma cópia do item com subtarefas e sub-itens, com prazo naquele dia.",
      "Os cards da lista e do quadro mostram o progresso das subtarefas (ex.: 3/5).",
      "Calendário refeito: agendas do Google escolhidas na própria página, com o nome e a cor de cada uma, visão de mês e de semana, e detalhes do evento com convidados.",
      "Adicionar pessoas a uma reunião direto pelos detalhes do evento (o Google manda o convite).",
      "Painel de peças no projeto: peças contratadas, usadas e saldo por categoria, peças por situação, refações e entregas do mês. Substitui o dashboard do Metabase.",
      "Solicitar novas peças pelo painel, com as mesmas regras de saldo e de urgentes do portal do cliente.",
      "Pedir refação de uma peça pela Marcação da Peça, com o motivo registrado no item.",
      "Sinais do briefing pelo Laya, como no portal: quando o pedido de peças indica urgência ou um cliente insatisfeito, a equipe recebe um comentário de aviso (o cliente não vê).",
      "Esta página de novidades, aberta pelo número da versão no rodapé da barra lateral.",
    ],
    fixes: [
      'Calendário: itens de trabalho apareciam de novo como evento da agenda "Plane" do Google, mesmo filtrados.',
      "Notas adesivas ficavam estreitas demais no menor tamanho do bloco da página inicial.",
      "Calendário: os dias do mês anterior apareciam com números negativos na visão de mês.",
      "Páginas: a lista de páginas e o editor podiam abrir numa tela de erro por causa do menu de ações da página.",
    ],
  },
  {
    version: "1.4.4",
    date: "2026-10-23",
    summary: "Página inicial redimensionável e agenda do Google na home.",
    features: [
      'Página inicial em 4 colunas: cada widget muda de largura e altura, sai da página e volta pelo bloco "Adicionar widget".',
      "Tarefas da página inicial com subtarefas, como o checklist dos itens de trabalho.",
      "Links rápidos aceitam itens de trabalho, além de sites.",
      "Widget Agenda: reuniões e compromissos do Google Calendar dos próximos dias, com botão para entrar na reunião.",
    ],
    fixes: ["O texto de uma subtarefa sumia ao recuar a linha com Tab logo depois de digitar."],
  },
  {
    version: "1.4.3",
    date: "2026-10-22",
    summary: "Subtarefas em árvore, ordem manual e correções de segurança.",
    features: [
      "Subtarefas dentro do item de trabalho, com sublistas, responsável e prazo, no estilo Trello/ClickUp.",
      "Ordem manual (arrastar) passou a ser o padrão nas listas e quadros.",
      "O código do item (PROJ-123) saiu da interface; os links antigos continuam funcionando.",
      "Login pelo Google aceita contas de fora da Pespo; Calendar e Drive seguem no app interno.",
    ],
    fixes: [
      "Correções de segurança do Plane original: escopo por projeto no histórico, comentários, busca, exportação e API; limite de tentativas no login.",
      'Os campos "Agrupar por" e "Dividir por" dos widgets de dashboard apareciam vazios.',
    ],
  },
  {
    version: "1.4.2",
    date: "2026-09-24",
    summary: "Plane atualizado e integrações com Google Calendar e Google Drive.",
    features: [
      "Base atualizada para a versão em desenvolvimento do Plane, com dashboards nativos e campos personalizados.",
      "Google Calendar nos dois sentidos: itens com data viram eventos e mudanças feitas no Google voltam para o item.",
      'Reuniões ligadas ao item de trabalho, com Google Meet e "Meet agora".',
      "Visão de calendário do workspace, com arrastar para mudar as datas.",
      "Google Drive: vincular arquivos ao item, abrir Docs, Sheets e Slides dentro do Pespo Hub e copiar para anexos.",
    ],
    fixes: [
      "Dropdowns abriam no canto da tela e não aceitavam clique nas opções.",
      "Reconectar o Google Calendar falhava depois de desconectar.",
    ],
  },
  {
    version: "1.4.1",
    date: "2026-09-04",
    summary: "Página inicial em blocos.",
    features: [
      "Página inicial em blocos, arrastáveis direto na página.",
      "Widget Tarefas: lista pessoal de tarefas na página inicial.",
    ],
    fixes: [],
  },
  {
    version: "1.4.0",
    date: "2026-08-31",
    summary: "Primeira versão do Pespo Hub, sobre o Plane 1.4.1.",
    features: [
      "Marca Pespo Hub e tradução completa para o português.",
      "Fuso horário de São Paulo e português como padrão.",
      "Marcação da Peça: pins na imagem ou no tempo do vídeo e botão de aprovação.",
      "Vídeos do Clapshot embutidos na descrição (comando /clapshot).",
      "Dashboard do Metabase por projeto.",
      "Sem as telas de planos pagos do Plane.",
    ],
    fixes: [],
  },
];

export const PESPO_HUB_VERSION = PESPO_RELEASES[0].version;

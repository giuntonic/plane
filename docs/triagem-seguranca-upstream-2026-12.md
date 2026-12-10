# Triagem de segurança do upstream — 10/12/2026

A triagem anterior foi em 20–22/10/2026 (ver "Correções de segurança do upstream trazidas por cherry-pick" em
`docs/pespo-customizations.md`). Desde então o `upstream/preview` recebeu uma leva grande de correções de segurança
(INFRA-11xx/12xx, WEB-100xx/104xx/105xx, SECU-\*). Esta lista compara o `upstream/preview` de 10/12 (`bfefb8d388`) com
o `pespo-preview-integration` (`1e6b5ee5cf`, que já tem os PRs #25, #26 e #27).

Método: `git log --cherry-pick --right-only origin/pespo-preview-integration...upstream/preview -- apps/api apps/live
packages/editor`, título por título. **Filtrar por palavras como "security" não basta**: várias correções têm só
"fix:" no título (ex.: WEB-9425, WEB-10019, SECU-261).

O lote 1 (só api, seções A e B) está na branch `claude/seguranca-upstream-2026-12`, por cherry-pick `-x`, em ordem de
data quando há dependência.

## A. Já na branch (cherry-pick feito)

**Testes do lote 1 inteiro (seções A e B), em 10/12:** suíte do backend com 2185 testes passando e 0 falhando.

Testes do upstream que precisaram de ajuste (o código não mudou por causa deles):

- `conftest.py` carrega `mock_celery` e `mock_redis` (parte de testes do upstream `0b9ca512c8`).
- `test_static_asset_disposition_app.py`: o anexo do teste passou a ser de um item visível. Desde o `d4927205c3` o board
  só serve anexo de item que mostra; o teste está quebrado no próprio upstream.
- `test_generic_asset_patch_scope.py`: o convidado do teste passou a ter "ver tudo". Também está quebrado no upstream:
  o `8eea1a025d` barra o convidado restrito em anexo sem item antes da regra testada. Na prática, um convidado restrito
  não consegue confirmar pela API v1 um envio que não é de um item. Nenhuma integração nossa faz isso.
- `test_rich_text_sanitization_app.py`: os módulos dos testes ganharam um ciclo (regra da 1.10).

**Homologação, em 10/12:** api e workers em `87b4c145ba`, com a migration `0154`. Dois roteiros, antes e depois, sobre
os mesmos dados (`/root/homolog-smoke/` na VPS): o de rotas e um novo, `smoke_conteudo.py`, que compara também o conteúdo
das respostas (419 checagens; dono, equipe, cliente com "ver tudo" e convidado restrito; app e API v1). Nenhum erro 500.
O que mudou, e por quê:

| Quem                                | O quê                                                                                                              | Correção                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| todos                               | listas de membros só com os campos que a tela usa                                                                  | WEB-10019                                 |
| equipe que não é admin do workspace | a lista de convites vem sem o link do convite (a opção "copiar link" some)                                         | `6d08dc10df`                              |
| dono e admin do workspace           | webhooks só com os campos da tela; visitas recentes, menções e anexos da v1 não trazem projeto de que não é membro | WEB-10019, WEB-10174, WEB-10024, WEB-9423 |
| cliente com "ver tudo"              | na API v1, sem e-mail dos outros e só com os projetos dele. **No app, nenhuma rota mudou de status**               | WEB-10372, WEB-10180                      |
| convidado restrito                  | 403 ou 404 em subitens, links, seguidores, arquivos e tudo da v1 de item que não criou                             | WEB-9423 e as da seção A                  |

O conteúdo existente (133 itens, 17 comentários, 8 páginas) sai igual do `nh3` novo, fora a formatação do `style` em 2
páginas. Escritas do dia a dia (comentar, editar item, projeto e módulo) responderam igual.

INFRA-1182 `ef9a7c1d41` (a migration de dados virou a nossa `0154`, porque a `0125` do upstream depende de uma
migration que não está na nossa cadeia), INFRA-1189 `53d64ef14d` e `d49dead7ce`, INFRA-499 `be4b4ab1e3`,
`618d0eb746` (OAuth do space), `72efad14a7`, `69b1f23990`, WEB-10178 `b0bb025921`, WEB-10186 `258e03cbcf`, WEB-10168
`8fc1cbc550`, WEB-10170 `2cffcce295`, WEB-10174 `4578ee31b4`, WEB-10184 `4b0901df0d`, WEB-10187 `bb466c10b7`,
`0da3b33f07`, WEB-10406 `52e3c6f4b0` (a parte do `apps/space` só entra no próximo build do space), `6d08dc10df`,
`bfefb8d388`, `d4927205c3`, INFRA-1153 `86d9b158fa` (só os testes desta correção no `test_email.py`), WEB-10404
`e9f1298888` (sanitização antes da regra do ciclo da 1.10), SECUR-236 `2cac83ee95` (`acervo_folder` continua só
leitura), WEB-10180 `4048d142fb` (trouxe junto o bloco do WEB-10024 na busca), INFRA-1195 `f5ad892dd8` (o
`redis.py` e o `test_redis.py` do upstream inteiros), WEB-10010 `05dfe5d08e`, WEB-10023 `ea63ca8ab6`, `8eea1a025d`,
WEB-10176 `514288c26c`, WEB-10179 `4cc356b2d8`, WEB-10172 `447733148f`, WEB-10173 `df04d09750`, WEB-10175
`33c1f9a83e`, WEB-10185 `038db35fdb`, WEB-10373 `8f88599ee3`, WEB-10377 `ab208a23cb`, WEB-10149 `9791d5184b`,
INFRA-1118 `a00293ec55` (com ele, as duas asserções do upstream em `test_issue_audit_fields.py` voltaram) e WEB-9423
`3a932da1b3` (o filtro Pespo de comentários só da equipe continua por fora).

## B. Segunda leva, também na branch (10/12)

Todos por `git cherry-pick -x`, em ordem de data. Com conflito resolvido à mão:

| Commit                                | O quê                                                                  | Como ficou no Hub                                                                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WEB-10025 `f08bc5e603`                | líder e responsável padrão do projeto precisam ser membros ativos      | só os testes desta correção em `test_projects.py`                                                                                                      |
| WEB-10024 `63d5265af9`                | busca no projeto só para membro ativo                                  | o código já tinha entrado com o WEB-10180; vieram os testes                                                                                            |
| WEB-10177 `ef559094a7`                | valida a entidade a que o anexo é ligado                               | mantido o tratamento Pespo de id vazio (`entity_id or None`)                                                                                           |
| WEB-10407 `b170133459`                | votos e membros públicos pelo anchor                                   | conflito só de import no teste                                                                                                                         |
| WEB-10372 `7f8aa4fb9d`                | esconde e-mails de convidados no `expand` da v1                        | a validação nova de etiquetas que veio no mesmo trecho ficou de fora (é de outro commit)                                                               |
| `77b9d20e2c`                          | não notifica convidado que não pode ver o item                         | sem mudança nas regras Pespo do `notification_task.py`                                                                                                 |
| WEB-10497 `327244d024`                | encerra todas as sessões quando o e-mail da conta muda                 | `is_email_verified` continua voltando para `False`; passou a marcar como verificado no lote 2 (seção C)                                                |
| WEB-10541 `b5f558f24e` + `451c870604` | capa do projeto e logo só com anexo próprio                            | ao lado das validações Pespo de reunião, avisos e Drive                                                                                                |
| SECU-261 `810f850d2f`                 | quem não é admin não apaga subitem de outra pessoa (o subitem é solto) | ao lado do `hide_team_only_comments`                                                                                                                   |
| WEB-10405 `4d2b52b6df`                | estilos inline só com propriedades do editor                           | `nh3` 0.2.18 → 0.3.8 em `requirements/base.txt` (sem `uv.lock`). Na cópia da homologação, o conteúdo só usa `background-color`, que continua permitido |

Sem conflito: `26e43c9b65`, `e72bf10fa5`, WEB-9425 `7805576c98`, `57a876da1d`, WEB-10020 `72df315335`, WEB-10019
`6190932e2b` (precisou do `4d3767910d`, que faz relação vazia sair `null` em vez de `{}` no `expand`), WEB-10182
`e25ac54fa3`, WEB-10188 `99a6f23d45`, WEB-10189 `cb9071f493`, `0502bf94b4`, WEB-10374 `4283491d40`, WEB-10288
`6a684a732f`, INFRA-1231 `3ad2c27f1c`, `541a36abc8` e SECU-275 `5468ae375a`.

Redundante: `982fe6dc4d` (o `redis.py` do INFRA-1195 já contém essa mudança).

## C. Convites: primeira parte do lote 2 (branch `claude/seguranca-convites-lote2`, 10/12)

Com cadastro desligado e senha ligada (a configuração da cópia da homologação), quem soubesse um e-mail convidado que
ainda não tinha conta se cadastrava com senha nesse e-mail e aceitava o convite, sem provar que o e-mail era dele.

| Upstream                | O que faz                                                                                                    | Conflito e decisão                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| INFRA-1126 `0a6fb5ecb3` | convite sem o token do link só vale para e-mail verificado; o link do convite sobrevive ao login (api e web) | `user/base.py`: marca o e-mail como verificado dentro da nossa transação que encerra as sessões. `api.service.ts`: fica o aviso Pespo de aprovação bloqueada, e entra a guarda que não recarrega a tela de entrada em 401 |
| INFRA-1126 `c2b4cc8d73` | instância sem SMTP (revertido pelo seguinte) e `project_id` no convite de projeto aceito                     | sem conflito                                                                                                                                                                                                              |
| WEB-10499 `10a3dfeda0`  | com cadastro desligado, só se cadastra quem prova o e-mail (código, Google ou o token do link)               | sem conflito                                                                                                                                                                                                              |
| WEB-9570 `7fe3e20e00`   | na primeira prova do e-mail, encerra senha, sessões e chaves de API de antes                                 | sem conflito; **ver o passo do deploy abaixo**                                                                                                                                                                            |

**Correção do Hub no mesmo lote:** liberar o e-mail de um cliente (Configurações › Clientes) punha direto no projeto
quem já tinha conta, mesmo sem o e-mail provado. Agora essa conta fica como convidada e entra no primeiro login por
código ou Google. Quem já está ou já esteve no espaço de trabalho continua entrando na hora.

**Passo do deploy:** o usuário `integracoes@pespo.com.br` não está verificado (na cópia da homologação) e tem as chaves
do n8n, do portal e do painel. Se alguém entrar nele por código ou Google, ou redefinir a senha, as chaves são
revogadas e as integrações param. Antes de trocar a api em produção, com o OK do Giuliano, marcar a conta como
verificada:

```bash
docker exec api python manage.py shell -c "from plane.db.models import User; print(User.objects.filter(email='integracoes@pespo.com.br').update(is_email_verified=True))"
```

Na mesma cópia há mais 4 contas da equipe sem verificação, todas com senha. No primeiro login por código ou Google, a
senha antiga deixa de valer (menos a do admin da instância, que é exceção).

**Testes:** suíte do backend com 2232 testes passando e 0 falhando; tipos do web sem erro. Na homologação
(`88766d3c7e` = esta branch + plane#37), os dois roteiros de antes não mudaram em nada (61 rotas e 419 checagens de
conteúdo), e o novo `/root/homolog-smoke/fluxo_convites.py` passou nos 17 passos: cliente, equipe e conta não provada, por
HTTP, com código e senha. Na imagem anterior, o mesmo roteiro acusa o cadastro indevido. O Google foi testado só na suíte.
As telas não foram conferidas no navegador.

## D. Resto do lote 2: api, live, web e space (branch `claude/seguranca-upstream-lote2`, 10/12)

Treze commits por `git cherry-pick -x`, com as quatro correções que chegaram depois da triagem (seção G).

| Correção   | Upstream     | O que fecha                                                                                                        |
| ---------- | ------------ | ------------------------------------------------------------------------------------------------------------------ |
| WEB-10009  | `0563730b94` | O servidor de edição ao vivo confere o acesso à página em **cada** conexão                                         |
| SECU-2     | `60d7b8455a` | `/convert-document/` e `/pdf-export/` do live exigem chave ou sessão; imagem externa do PDF só de endereço público |
| WEB-10191  | `5071f2cad7` | Ids do PDF precisam ser UUID                                                                                       |
| WEB-10027  | `3c5e52fd96` | A rota antiga de anexos recusa POST; o id do anexo perde a query string                                            |
| INFRA-1222 | `bdb24bcc08` | O editor só manda para a API ids de anexo que são UUID                                                             |
| INFRA-1243 | `143f247182` | HTML colado no editor é lido num documento inerte                                                                  |
| INFRA-1223 | `d375d6da6e` | Link do editor abre pelo próprio link clicado, sempre com `noopener`                                               |
| WEB-10190  | `cfd3dc1ea1` | Cor gravada no texto só vira estilo se for uma cor                                                                 |
| WEB-10169  | `d01950a222` | Código de login passa de 6 para 8 dígitos                                                                          |
| WEB-10556  | `fd227964cd` | Dono de ciclo na API v1 precisa ser membro ativo do projeto                                                        |
| INFRA-1537 | `cb8d8935f6` | A API do god-mode só aceita sessão criada pelo login do god-mode                                                   |
| WEB-10558  | `7c8be2b084` | Item da entrada não sai da triagem por `state`/`parent` crus                                                       |
| WEB-10559  | `d1af232b10` | Relatórios do upstream seguem a regra do convidado restrito                                                        |

O roteiro que confere a edição ao vivo de ponta a ponta, com WebSocket de verdade, é o
`/root/homolog-smoke/fluxo_live.sh`.

**Ajustes do Hub:**

- Dois `fix(pespo)` em `apps/live/src/lib/auth.ts`, porque a WEB-10009 foi escrita para o Hocuspocus 3 e o fork usa o
  2.15. (1) As configurações da conexão chegam em `connection`, não em `connectionConfig`. (2) O projeto da página volta
  no **retorno** do hook: com uma extensão que tenha `onConnect` (o logger tem), o Hocuspocus 2 troca o objeto de
  contexto por uma cópia durante a espera pela api, e o que se grava nele depois some. Sem os dois, nenhuma página abria.
  O segundo só apareceu na homologação; o `auth-hocuspocus.integration.test.ts` agora o cobre com um servidor real.
- O import do editor no live continua `@plane/editor` (o upstream passou para `@plane/editor/server`).
- Os testes de `packages/editor` e `packages/services` não rodam no fork (sem vitest nem biblioteca de DOM). O de ids
  de anexo foi para `packages/utils` e o de cores para `apps/live`; os de link e de colar ficaram de fora.
- Conflitos resolvidos a favor do Hub: o campo do código no space (só mudou o exemplo) e os idiomas `bg` e `nl`.

**Ordem do deploy:** api e workers **antes** do live, depois web e space. O live novo pergunta à api se a pessoa pode
abrir a página e recusa a conexão se ela não souber responder; e só aceita converter documento com a chave que o worker
novo envia (`LIVE_SERVER_SECRET_KEY`, já configurada nos dois). Sem migration e sem variável nova. Admin não muda de
imagem, mas quem estiver no god-mode precisa entrar de novo.

**Conferido na homologação:** api nova com live antigo funciona igual a antes (o intervalo do deploy); `fluxo_live.sh`
antes e depois; `fluxo_convites.py` 17/17 com o código de 8 dígitos; `smoke_homolog.py` sem diferença e
`smoke_conteudo.py` só com o relatório do convidado restrito (WEB-10559); na tela, escrever, colorir, link, imagem e cor
de célula. Lá a duplicação de imagem copiada falha, e falharia sem o lote: a api copia o arquivo pelo endereço público,
que na homologação passa pelo Cloudflare Access.

**Pendência achada no caminho (do upstream, já na produção):** `page_version_task.py` lê `page.description`, campo que
virou `description_json`. O erro é só registrado no log, e nenhuma versão de página é gravada: o histórico fica vazio.

## E. Dependências (por último, com build)

Python: `7466675e47`, `490619341f` (djangorestframework e toml), `a0efb67369`/`ec1e5de810` (dependabot), Trivy
`00ecb1253d`, `f7dbd74578`, `92054a2746`, `723bb178f9`, `abef17ae2e`. O fork usa `apps/api/requirements/*.txt`, não
`uv.lock`: aplicar as mesmas versões lá. JS: `5fcc65f6dd` (fast-uri) e os pins do `pnpm-workspace.yaml`, com
`pnpm install` e build.

## F. Fora (não se aplicam ao Hub)

`2f2b981fe7` (instalador AIO), `2774fbc639` (Caddy do proxy do Plane, que não usamos), `da0130bdee` (credenciais do
MinIO por instalação; já usamos usuário IAM próprio), `2f625fc743` (migration que tira um campo sem uso), `9a2e404025`
(aviso no admin), `8d650dd0f7` (CI), `23dcfbff5e`, os de imagem do MinIO e do modo sem internet, e os de bug ou
recurso sem relação com segurança.

## G. Chegaram ao upstream depois desta triagem (10/12, até 13h48)

Portadas com o resto do lote 2 (seção D): WEB-10559, WEB-10558, INFRA-1537 e WEB-10556. O WEB-9570 entrou com os
convites. Nova busca no upstream em 10/12 à tarde: nada novo.

## Pontos de atenção do Hub

- Convites (seção C): ao mexer neles, rodar `test_pespo_client*` e o `fluxo_convites.py` na homologação.
- E-mails escondidos de convidados (`4cc356b2d8`, `7f8aa4fb9d`): conferir as telas que o cliente vê (responsáveis,
  aprovação, mês do cliente).
- Estilos inline (`4d2b52b6df`): a allowlist do `content_validator.py` tem os nós Pespo (Clapshot, Google Drive).
- Código de 8 dígitos (`d01950a222`): muda o login de todo mundo. Só o exemplo do campo mudou; o campo nunca limitou o
  tamanho. O código de **troca de e-mail** continua com 6 dígitos.
- Edição ao vivo: ao mexer no live ou na permissão de páginas, rodar o `fluxo_live.sh` na homologação.
- Módulo exige ciclo (1.10): testes do upstream que criam módulo sem ciclo precisam de um ciclo.

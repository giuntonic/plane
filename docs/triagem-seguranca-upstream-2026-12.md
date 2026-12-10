# Triagem de segurança do upstream — 10/12/2026

A triagem anterior foi em 20–22/10/2026 (ver "Correções de segurança do upstream trazidas por cherry-pick" em
`docs/pespo-customizations.md`). Desde então o `upstream/preview` recebeu uma leva grande de correções de segurança
(INFRA-11xx/12xx, WEB-100xx/104xx/105xx, SECU-*). Esta lista compara o `upstream/preview` de 10/12 (`bfefb8d388`) com
o `pespo-preview-integration` (`1e6b5ee5cf`, que já tem os PRs #25, #26 e #27).

Método: `git log --cherry-pick --right-only origin/pespo-preview-integration...upstream/preview -- apps/api apps/live
packages/editor`, título por título. **Filtrar por palavras como "security" não basta**: várias correções têm só
"fix:" no título (ex.: WEB-9425, WEB-10019, SECU-261).

A branch `claude/seguranca-upstream-2026-12` tem o trabalho começado (cherry-pick `-x`, em ordem de data quando há
dependência).

## A. Já na branch (cherry-pick feito)

**Suíte do backend em 10/12, com o que está nesta seção:** 1893 passaram, 4 falharam e 20 deram erro. As 24 eram
dos testes, não do código, e passaram depois de quatro ajustes (os 6 arquivos afetados: 64 passaram; a suíte inteira
precisa rodar de novo): o `conftest.py` passou a carregar `mock_celery` e `mock_redis` (a parte de testes do upstream
`0b9ca512c8`; 20 testes davam erro de fixture); `test_spaces_board_object_scope_app.py` perdeu o
`from django.utils import timezone` na resolução de conflito do `d4927205c3`; o teste do anexo público em
`test_static_asset_disposition_app.py` criava o anexo sem item e, desde o próprio `d4927205c3`, recebia 404 (o
upstream tem o mesmo teste quebrado); e os testes de sanitização de módulo ganharam um ciclo (regra da 1.10). Ainda
sem teste na homologação.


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

## B. Faltam, só api, com conflito conhecido

| Commit | O quê | Observação |
|---|---|---|
| `7805576c98` WEB-9425 | escrita pela API externa limitada ao papel de quem tem a chave | dependência do `57a876da1d` (cria o `test_api_write_roles.py`) |
| `57a876da1d` | upload de anexo pela v1 exige ser membro ativo | depois do WEB-9425 |
| `63d5265af9` WEB-10024 | busca no projeto só para membro ativo | o bloco principal já entrou com o WEB-10180; pode ficar vazio |
| `f08bc5e603` WEB-10025 | líder e responsáveis precisam ser membros ativos | conflito só em `test_projects.py` |
| `ef559094a7` WEB-10177 | valida a entidade a que o asset é ligado | conflito em `asset/v2.py` (tem código Pespo de capa e revisão) |
| `7f8aa4fb9d` WEB-10372 | esconde e-mails de convidados no `expand` da v1 | depende do INFRA-1118 (já entrou) |
| `b170133459` WEB-10407 | votos e membros públicos pelo anchor | conflito só em teste |
| `541a36abc8` | relações só com itens que a pessoa pode ver | `permissions/__init__.py` |
| `77b9d20e2c` | não notifica convidado que não pode ver o item | `notification_task.py` tem código Pespo |
| `10a3dfeda0` WEB-10499 | prova do e-mail convidado para aceitar convite ou se cadastrar | **cuidado**: os logins do cliente Pespo usam `WorkspaceMemberInvite` já aceito e `attach_client_logins` |
| `b5f558f24e` WEB-10541 + `451c870604` | capa do projeto e logo só com asset próprio | conflito no serializer do projeto (`acervo_folder`) |
| `4d2b52b6df` WEB-10405 | estilos inline só com propriedades do editor | conflito em `pyproject.toml`/`uv.lock` (o fork usa `requirements/*.txt`); conferir a allowlist dos nós Pespo no `content_validator.py` |

## C. Faltam, só api, ainda não tentados

`26e43c9b65` (recusa corpo JSON escalar na v1), `e72bf10fa5` (tamanho do anexo como texto; robustez contra
`1e400`), WEB-10019 `6190932e2b` (`fields=` respeitado no `DynamicBaseSerializer`), WEB-10020 `72df315335` (upload de
capa do projeto preso ao workspace e a admins), WEB-10182 `e25ac54fa3` (PATCH de asset pela API confere o direito de
editar), WEB-10188 `99a6f23d45` (limite de tamanho das respostas buscadas fora), WEB-10189 `cb9071f493` (origens de
CORS; conferir o que o `.env` define), INFRA-1126 `c2b4cc8d73`, `0502bf94b4` (proxy do Unsplash), INFRA-1231
`3ad2c27f1c` (`NUM_PROXIES` padrão 1: certo para `plane.` atrás só do Caddy), WEB-10288 `6a684a732f`, WEB-10374
`4283491d40`, WEB-10497 `327244d024` (encerra as sessões quando o e-mail da conta muda), SECU-261 `810f850d2f` (não
apaga sub-itens de outras pessoas), SECU-275 `5468ae375a` (`deleted_at` e `progress_snapshot` fora da edição do
ciclo), `982fe6dc4d` (pode já estar coberto pelo `redis.py` do INFRA-1195).

## D. Lote 2: api junto com web, space, live ou editor (rebuild dessas imagens e teste de tela)

WEB-10027 `3c5e52fd96` (POST legado de file-asset; api, space e packages), WEB-10009 `0563730b94` (acesso à página
em cada socket do live), SECU-2 `60d7b8455a` (autenticação dos endpoints HTTP do live e das imagens do PDF), WEB-10191
`5071f2cad7` (ids do PDF no live), INFRA-1222 `bdb24bcc08`, INFRA-1223 `d375d6da6e`, INFRA-1243 `143f247182`,
WEB-10190 `cfd3dc1ea1` (editor), WEB-10169 `d01950a222` (código de login com 8 dígitos: o campo do web e do space
precisa aceitar) e INFRA-1126 `0a6fb5ecb3` (e-mail verificado para aceitar convite; api e web).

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

## Pontos de atenção do Hub

- Convites (`10a3dfeda0`, `0a6fb5ecb3`, `c2b4cc8d73`): testar `test_pespo_clients*` e, na homologação, o primeiro
  login por código de um e-mail de cliente cadastrado em Configurações › Clientes.
- E-mails escondidos de convidados (`4cc356b2d8`, `7f8aa4fb9d`): conferir as telas que o cliente vê (responsáveis,
  aprovação, mês do cliente).
- Estilos inline (`4d2b52b6df`): a allowlist do `content_validator.py` tem os nós Pespo (Clapshot, Google Drive).
- Código de 8 dígitos (`d01950a222`): muda o login de todo mundo; entra junto com o web e o space.
- Módulo exige ciclo (1.10): testes do upstream que criam módulo sem ciclo precisam de um ciclo.

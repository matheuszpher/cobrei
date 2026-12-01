# Cobrei: contrato da API

Base: `/api`, em JSON nos dois sentidos.

| Ambiente | Endereço |
|---|---|
| Local (API direta) | `http://localhost:3333/api` |
| Local (pelo site no Docker, via nginx) | `http://localhost:8080/api` |
| Produção | `https://cobrei-xd6r.onrender.com/api` |

Todas as rotas, exceto `/auth/*`, `/health` e `/saude`, exigem `Authorization: Bearer <token>`. O token identifica a loja: cada requisição só enxerga os dados dela.

Valores em reais como número (ex.: `12.5`). Datas em ISO 8601. Datas sem hora (`AAAA-MM-DD`) valem como o dia no horário de Brasília.

## Erros

Sempre no formato `{ "erro": "mensagem" }`.

| Status | Quando |
|---|---|
| 400 | Corpo inválido (Zod), JSON malformado, filtro inválido ou regra de dado (RN03, RN09) |
| 401 | Sem token, token inválido ou expirado, e-mail ou senha errados |
| 404 | Registro não existe, id fora do formato ou registro de outra loja |
| 409 | Regra de negócio violada (RN01, RN04, RN05, RN10) ou e-mail já cadastrado |
| 413 | Corpo grande demais |
| 429 | Mais de 20 tentativas de login ou cadastro em 15 minutos pelo mesmo IP |

## Autenticação

- `POST /auth/cadastro` `{ nomeLoja, nome, email, senha }` → `201 { token, usuario }`
  - `nomeLoja` e `nome`: 2 a 80 caracteres. `senha`: 8 a 72 caracteres. O e-mail é guardado em minúsculas.
  - 409 se o e-mail já existir.
- `POST /auth/login` `{ email, senha }` → `200 { token, usuario }`
  - 401 se e-mail ou senha não conferirem.

`usuario = { id, nome, nomeLoja, email }`. O token é um JWT válido por 8 horas.

Loja de demonstração: `admin@fiado.com`. Localmente a senha é `123456`; em produção é o valor de `ADMIN_SENHA` no Render.

## Clientes

- `GET /clientes?busca=` → `Cliente[]` ordenados por nome. A busca procura no nome e no telefone.
- `GET /clientes/:id` → `Cliente & { vendas: Venda[], pagamentos: Pagamento[] }`
- `POST /clientes` `{ nome, telefone, email?, endereco?, limiteCredito, observacao? }` → `201 Cliente`
- `PUT /clientes/:id` (mesmo corpo, todos os campos opcionais) → `Cliente`
- `DELETE /clientes/:id` → `204`. Apaga junto as vendas quitadas, os pagamentos e as cobranças. 409 se tiver saldo devedor (RN04).

`Cliente = { id, usuarioId, nome, telefone, email, endereco, limiteCredito, observacao, criadoEm, saldoDevedor }`

## Vendas (fiado)

- `GET /vendas?status=ABERTA|PARCIAL|QUITADA&clienteId=` → `Venda[]`, da mais recente para a mais antiga
- `GET /vendas/:id` → `Venda`
- `POST /vendas` `{ clienteId, vencimento, valor, descricao? }` → `201 Venda`
  - 400 se o vencimento for anterior ao dia da venda (RN09).
  - 409 se o saldo do cliente mais o valor passar do limite de crédito (RN01).
- `DELETE /vendas/:id` → `204`. 409 se já tiver pagamento (RN05).

`Venda = { id, clienteId, cliente: { id, nome }, data, vencimento, total, valorPago, saldo, status, diasAtraso, descricao }`

`valorPago`, `saldo`, `status` e `diasAtraso` são calculados a cada consulta.

## Pagamentos

- `GET /pagamentos?clienteId=` → `Pagamento[]`, do mais recente para o mais antigo
- `POST /pagamentos` `{ vendaId, valor, forma?: "DINHEIRO"|"PIX"|"CARTAO" }` → `201 Pagamento` (forma padrão: `DINHEIRO`)
  - 400 se o valor for zero ou maior que o saldo da venda (RN03).
- `DELETE /pagamentos/:id` → `204` (estorno)

`Pagamento = { id, vendaId, clienteId, cliente: { nome }, valor, forma, data }`

## Devedores e cobrança

- `GET /devedores` → lista ordenada do atraso mais antigo para o mais novo; empate pelo maior saldo:

```
{
  cliente: { id, nome, telefone },
  saldo, diasAtraso, vencimentoMaisAntigo, vendasEmAberto,
  nivel: "EM_DIA" | "ATENCAO" | "CRITICO",
  ultimaCobranca: string | null
}[]
```

Regra (RN02): `diasAtraso` são os dias desde o vencimento mais antigo em aberto (0 se nada venceu). EM_DIA = 0, ATENCAO = 1 a 30, CRITICO = mais de 30.

- `POST /cobrancas/:clienteId` → `201 { notificacao, mensagem, link }`
  - `link` no formato `https://wa.me/55...?text=...`, com a mensagem assinada com o nome da loja.
  - 409 se o cliente não tiver saldo devedor (RN10).
- `GET /cobrancas` → `Notificacao[]`, da mais recente para a mais antiga

`Notificacao = { id, clienteId, cliente: { nome }, canal: "WHATSAPP", mensagem, criadaEm }`

## Painel

- `GET /dashboard` →

```
{
  totalEmAberto, totalVencido, clientesDevendo, recebidoNoMes, vendidoNoMes,
  faixasAtraso: [{ faixa: "Em dia" | "1-30 dias" | "31-60 dias" | "60+ dias", valor }],
  ultimos6Meses: [{ mes: "2026-06", vendido, recebido }],
  topDevedores: Devedor[]   // os 5 primeiros do ranking
}
```

## Saúde

- `GET /health` → `{ status: "ok" }`
- `GET /saude` → `{ status: "ok" }` (usada pelo health check do Render)

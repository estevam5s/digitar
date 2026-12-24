<div align="center">

<img src="public/icone.svg" alt="Teclado Vivo" width="96" />

# Teclado Vivo

**Treino de digitação no navegador: testes por tempo, por palavras, citações, código e modo livre, com ranking e perfil por conta.**

Um servidor Node 24 sem nenhuma dependência externa serve o app estático e uma API pequena para contas, resultados,
perfil e ranking. Os dados ficam num SQLite embutido (`node:sqlite`) dentro de um volume do contêiner na VPS.

[Abrir o Teclado Vivo](https://digitar.estevamsouza.com.br) · [Ranking](https://digitar.estevamsouza.com.br/ranking) · [Sobre](https://digitar.estevamsouza.com.br/sobre)

![Node.js](https://img.shields.io/badge/Node.js_24-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/node:sqlite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript_puro-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Traefik](https://img.shields.io/badge/Traefik-24A1C1?style=flat-square&logo=traefikproxy&logoColor=white)
![Dependências](https://img.shields.io/badge/dependências_npm-0-111827?style=flat-square)

</div>

> **Vai continuar o projeto (pessoa ou agente de IA)?** Tudo cabe em três arquivos: `server.mjs` (API e banco),
> `public/app.js` (o app inteiro) e `public/dados.js` (palavras, citações e trechos de código). Não adicione
> dependências: a imagem roda somente leitura e o objetivo é continuar sem `npm install`.

---

## Sumário

1. [Em números](#em-números)
2. [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
3. [Funcionalidades](#funcionalidades)
4. [Arquitetura](#arquitetura)
5. [Stack](#stack)
6. [Estrutura do repositório](#estrutura-do-repositório)
7. [Banco de dados](#banco-de-dados)
8. [API](#api)
9. [Segurança](#segurança)
10. [Rodar localmente](#rodar-localmente)
11. [Publicar](#publicar)
12. [Problemas comuns](#problemas-comuns)
13. [Licença](#licença)

---

## Em números

| Item | Quantidade |
|---|---|
| Modos de teste | 6 (tempo, palavras, citação, zen, código e personalizado) |
| Palavras no dicionário | 476 em português e 513 em inglês |
| Citações | 21 em português e 12 em inglês |
| Trechos de código para digitar | 12 (Python) |
| Temas de cor | 7 (nanquim, papel, musgo, mar, ameixa, giz e contraste) |
| Rotas da API | 9 |
| Tabelas no SQLite | 3 (usuários, sessões e resultados) |
| Dependências npm | 0 |
| Linhas de código | ~1.060 (servidor 188, app 556, dados 62, estilo 171) |
| Memória do contêiner | limite de 128 MB e meio processador |

---

## Como funciona em 30 segundos

1. Você abre o site e começa a digitar: o teste parte na primeira tecla.
2. Ao terminar, o app calcula palavras por minuto (líquidas e brutas), precisão, consistência e os erros por tipo.
3. Sem conta, o resultado fica só na tela. Com conta, ele vai para o seu perfil e disputa o ranking do mesmo modo, valor e idioma.
4. `tab` + `enter` recomeça; `esc` ou `ctrl` + `shift` + `p` abre a paleta de comandos para trocar modo, tema ou idioma sem mouse.

---

## Funcionalidades

| Recurso | O que faz |
|---|---|
| Teste por tempo | 15, 30, 60 ou 120 segundos com texto gerado sem fim |
| Teste por palavras | Quantidade fixa de palavras; o tempo é o resultado |
| Citação | Frase completa sorteada no idioma escolhido |
| Zen | Digitação livre, sem texto-alvo, para aquecer |
| Código | Trechos reais de Python, com recuo e quebras de linha |
| Personalizado | Você cola o texto que quer treinar |
| Pontuação e números | Liga sinais e números no meio das palavras |
| Paleta de comandos | Busca qualquer ajuste pelo teclado |
| Perfil | Melhores marcas por modo, histórico e tempo total digitando |
| Ranking | Melhor resultado de cada pessoa por modo, valor e idioma |
| Ajustes | Tema, formato do cursor, idioma e preferências salvas no navegador |

---

## Arquitetura

```
navegador ──HTTPS──> Traefik (EasyPanel) ──> contêiner digitar (Node 24, somente leitura)
                                                 ├─ /public  (app estático)
                                                 ├─ /api/*   (contas, resultados, perfil, ranking)
                                                 └─ /data/digitar.db  (SQLite em volume)
```

Rotas do app como `/perfil/<nome>` e `/ranking` caem no `index.html` e o roteamento acontece no navegador.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Servidor | Node.js 24, `node:http`, `node:sqlite`, `node:crypto` |
| App | JavaScript puro em módulo, sem framework nem build |
| Fontes | IBM Plex Mono e Space Grotesk |
| Hospedagem | Contêiner Docker na VPS, atrás do Traefik do EasyPanel |

---

## Estrutura do repositório

```
server.mjs        servidor, API, sessões, limite por IP e cabeçalhos de segurança
public/
  index.html      casca do app (topo, tela, rodapé, paleta de comandos)
  app.js          testes, cálculo das métricas, telas, temas e atalhos
  dados.js        palavras (pt e en), citações e trechos de código
  estilo.css      visual e os 7 temas
  icone.svg       ícone do app
Dockerfile        imagem node:24-slim, usuário node, healthcheck em /healthz
deploy.sh         envia para a VPS e recria o contêiner
```

---

## Banco de dados

| Tabela | Guarda |
|---|---|
| `usuarios` | nome (único, sem diferenciar maiúsculas), hash da senha, bio, teclado, testes iniciados e segundos digitando |
| `sessoes` | hash SHA-256 do token de sessão, dono e validade (60 dias) |
| `resultados` | modo, valor, idioma, opções, WPM, bruto, precisão, consistência, acertos, erros, extras, perdidos e duração |

Índices: ranking por `(modo, valor, idioma, wpm desc)` e histórico por `(usuario_id, criado_em desc)`.

---

## API

| Método e rota | O que faz |
|---|---|
| `GET /api/eu` | Quem está logado |
| `POST /api/conta/criar` | Cria conta (3 a 24 caracteres; senha de 8 a 128) |
| `POST /api/conta/entrar` | Entra |
| `POST /api/conta/sair` | Sai e apaga a sessão |
| `PATCH /api/conta` | Atualiza bio e teclado |
| `POST /api/iniciado` | Conta um teste iniciado |
| `POST /api/resultados` | Grava um resultado (validado no servidor) |
| `GET /api/perfil/<nome>` | Perfil público |
| `GET /api/ranking` | Ranking por modo, valor e idioma |

---

## Segurança

- Senhas com `scrypt` e sal aleatório; comparação em tempo constante.
- Token de sessão aleatório de 32 bytes; no banco fica só o hash. Cookie `HttpOnly; Secure; SameSite=Lax`.
- Limite por IP: 10 tentativas de conta a cada 15 minutos e 40 resultados por minuto.
- Escritas na API exigem a mesma origem; CSP sem scripts de terceiros e `frame-ancestors 'none'`.
- Contêiner somente leitura, usuário sem privilégio, `/tmp` em memória e limite de memória e CPU.

---

## Rodar localmente

```bash
DATA_DIR=./dados PORT=3000 node --no-warnings server.mjs
# abra http://localhost:3000
```

Precisa do Node 24 (o `node:sqlite` vem embutido). Não há `npm install`.

---

## Publicar

```bash
./deploy.sh
```

O script envia `server.mjs`, `Dockerfile` e `public/` para `/opt/digitar/app` na VPS, guarda a imagem atual como
`digitar:anterior`, constrói a nova e recria o contêiner na rede do EasyPanel. Os dados em `/opt/digitar/dados` não
são tocados. Voltar: `docker tag digitar:anterior digitar:1` e rodar o mesmo `docker run` do script.

---

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| "Teste curto demais para contar" | Testes com menos de 2 segundos ou sem acerto não são gravados |
| 429 ao entrar | Limite de tentativas por IP; espere 15 minutos |
| 403 "origem não permitida" | Escrita vinda de outro domínio; use o próprio site |
| Contêiner reiniciando | Veja `docker logs digitar`; o volume precisa pertencer ao usuário 1000 |

---

## Licença

Software proprietário. Todos os direitos reservados. Uso restrito ao titular do repositório e a quem ele autorizar.

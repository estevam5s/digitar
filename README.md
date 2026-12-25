<div align="center">

<img src="public/icone.svg" alt="Logo: Teclado Vivo" width="120" />

# Teclado Vivo: treino de digitação

**Testes por tempo, por palavras, citações, código e modo livre, com ranking e perfil por conta.**

Um servidor Node 24 sem nenhuma dependência externa serve o aplicativo e uma API pequena para contas, resultados, perfil e ranking. Os dados ficam num SQLite embutido (`node:sqlite`), num volume do contêiner.

🔗 **Produção:** [digitar.estevamsouza.com.br](https://digitar.estevamsouza.com.br) · **Ranking:** [digitar.estevamsouza.com.br/ranking](https://digitar.estevamsouza.com.br/ranking)

> 🤝 **Vai continuar o projeto (você ou outro agente/dev)?** O banco é um arquivo em `/opt/digitar/dados`, na VPS. Copie-o antes de recriar o contêiner e nunca apague o volume.

<br/>

![Node.js 24](https://img.shields.io/badge/Node.js_24-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Traefik](https://img.shields.io/badge/Traefik-24A1C1?style=for-the-badge&logo=traefikproxy&logoColor=white)

</div>

---

## 📑 Sumário

1. [O que é](#-o-que-é)
2. [É um SaaS ou Micro-SaaS?](#-é-um-saas-ou-micro-saas)
3. [Em números](#-em-números)
4. [Como funciona em 30 segundos](#-como-funciona-em-30-segundos)
5. [Funcionalidades](#-funcionalidades)
6. [Arquitetura](#-arquitetura)
7. [Stack](#-stack)
8. [Estrutura do repositório](#-estrutura-do-repositório)
9. [Banco de dados](#-banco-de-dados)
10. [API](#-api)
11. [Segurança](#-segurança)
12. [Rodar localmente](#-rodar-localmente)
13. [Publicar](#-publicar)
14. [Problemas comuns](#-problemas-comuns)
15. [Perguntas frequentes](#-perguntas-frequentes)
16. [Licença](#-licença)

---

## 🎯 O que é

Teclado Vivo: treino de digitação no navegador com testes por tempo, palavras, citação, código e modo livre, ranking e perfil. Node 24 sem dependências, SQLite embutido e Docker na VPS.

---

## 🏷 É um SaaS ou Micro-SaaS?

Site aberto e gratuito, com conta opcional para entrar no ranking.

---

## 📊 Em números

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

## ⚡ Como funciona em 30 segundos

1. Você abre o site e começa a digitar: o teste parte na primeira tecla.
2. Ao terminar, o app calcula palavras por minuto (líquidas e brutas), precisão, consistência e os erros por tipo.
3. Sem conta, o resultado fica só na tela. Com conta, ele vai para o seu perfil e disputa o ranking do mesmo modo, valor e idioma.
4. `tab` + `enter` recomeça; `esc` ou `ctrl` + `shift` + `p` abre a paleta de comandos para trocar modo, tema ou idioma sem mouse.

---

## 🧩 Funcionalidades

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

## 🧠 Arquitetura

```
navegador ──HTTPS──> Traefik (EasyPanel) ──> contêiner digitar (Node 24, somente leitura)
                                                 ├─ /public  (app estático)
                                                 ├─ /api/*   (contas, resultados, perfil, ranking)
                                                 └─ /data/digitar.db  (SQLite em volume)
```

Rotas do app como `/perfil/<nome>` e `/ranking` caem no `index.html` e o roteamento acontece no navegador.

---

## 🧱 Stack

| Camada | Tecnologia |
|---|---|
| Servidor | Node.js 24, `node:http`, `node:sqlite`, `node:crypto` |
| App | JavaScript puro em módulo, sem framework nem build |
| Fontes | IBM Plex Mono e Space Grotesk |
| Hospedagem | Contêiner Docker na VPS, atrás do Traefik do EasyPanel |

---

## 🧠 Estrutura do repositório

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

## 💾 Banco de dados

| Tabela | Guarda |
|---|---|
| `usuarios` | nome (único, sem diferenciar maiúsculas), hash da senha, bio, teclado, testes iniciados e segundos digitando |
| `sessoes` | hash SHA-256 do token de sessão, dono e validade (60 dias) |
| `resultados` | modo, valor, idioma, opções, WPM, bruto, precisão, consistência, acertos, erros, extras, perdidos e duração |

Índices: ranking por `(modo, valor, idioma, wpm desc)` e histórico por `(usuario_id, criado_em desc)`.

---

## 🧭 API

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

## 🔒 Segurança

- Senhas com `scrypt` e sal aleatório; comparação em tempo constante.
- Token de sessão aleatório de 32 bytes; no banco fica só o hash. Cookie `HttpOnly; Secure; SameSite=Lax`.
- Limite por IP: 10 tentativas de conta a cada 15 minutos e 40 resultados por minuto.
- Escritas na API exigem a mesma origem; CSP sem scripts de terceiros e `frame-ancestors 'none'`.
- Contêiner somente leitura, usuário sem privilégio, `/tmp` em memória e limite de memória e CPU.

---

## 💻 Rodar localmente

```bash
DATA_DIR=./dados PORT=3000 node --no-warnings server.mjs
# abra http://localhost:3000
```

Precisa do Node 24 (o `node:sqlite` vem embutido). Não há `npm install`.

---

## 🚀 Publicar

```bash
./deploy.sh
```

O script envia `server.mjs`, `Dockerfile` e `public/` para `/opt/digitar/app` na VPS, guarda a imagem atual como
`digitar:anterior`, constrói a nova e recria o contêiner na rede do EasyPanel. Os dados em `/opt/digitar/dados` não
são tocados. Voltar: `docker tag digitar:anterior digitar:1` e rodar o mesmo `docker run` do script.

---

## 🩹 Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| "Teste curto demais para contar" | Testes com menos de 2 segundos ou sem acerto não são gravados |
| 429 ao entrar | Limite de tentativas por IP; espere 15 minutos |
| 403 "origem não permitida" | Escrita vinda de outro domínio; use o próprio site |
| Contêiner reiniciando | Veja `docker logs digitar`; o volume precisa pertencer ao usuário 1000 |

---

## ❓ Perguntas frequentes

**Preciso de conta para treinar?**
Não. A conta serve para guardar resultados e aparecer no ranking.

**Por que não há `node_modules`?**
O servidor usa só o que já vem no Node 24.

---

## 📄 Licença

Software proprietário. Todos os direitos reservados. Uso restrito ao titular do repositório e a quem ele autorizar.

---

<div align="center">

Feito por [Estevam Souza](https://www.estevamsouza.com.br)

</div>

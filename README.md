# Olha-A-Bomba-Desgraç[ReadMe.md](https://github.com/user-attachments/files/35574146/ReadMe.md)
a-
Jogo de arena explosivo estilo arcade com multiplayer online (até 4 jogadores) em Node.js + Socket.IO, 9 arenas temáticas, 5 modos de jogo, customização completa de robôs e suporte para PC e celular!
# 💣 OLHA BOMBA, DESGRAÇA! — Edição Arcade

Jogo de arena explosivo estilo arcade feito em **HTML5 Canvas + Node.js + Socket.IO**, com suporte para **até 4 jogadores online**, modos caóticos, arenas interativas, customização completa de robôs e controles para PC e celular!

---

## 🎮 Principais Recursos

### 🌐 Multiplayer Online (até 4 Jogadores)
* **Salas por Código ou Link de Convite (`?sala=CODIGO`):** Crie uma sala e convide até 3 amigos com 1 clique (vagas livres são preenchidas automaticamente por Bots).
* **Mural de Salas Públicas:** Veja salas abertas no servidor e entre direto.
* **Ranking Global (👑 Top 10):** Registra e exibe os maiores campeões do servidor.
* **Emotes de Zueira & Kill Feed:** Mande reações acima da cabeça do robô durante a partida e acompanhe quem mandou quem de arrasta.
* **Baixa Latência:** Predição local, pacotes `volatile` no Socket.IO e medidor de ping (`ms`) em tempo real.

### 🔥 Modos de Jogo & Arenas
* **5 Modos:** Arcade, Battle Royale, Zona Verde, Sobrevivência (1 vida) e Caça ao Tesouro.
* **9 Arenas Temáticas:** Piquenique, Parque, Banheiro *(bolhas que prendem)*, Polar *(piso escorregadio)*, Castelo e Fazenda *(portais de teletransporte)*, Jardim, Cidade e Espaço.
* **Morte Súbita:** Nos últimos 30 segundos, paredes indestrutíveis fecham a arena em espiral.
* **Modo Difícil 🔦:** Efeito de lanterna reduzindo o campo de visão + Bots com IA mais agressiva.

### 🤖 Customização & Power-ups
* **Robô Personalizável por Parte do Corpo:** Escolha cor, expressão facial e combine acessórios na **Cabeça**, **Rosto**, **Braços** e **Pés** (incluindo itens secretos desbloqueáveis via **🏆 Troféus**).
* **Itens & Armas Especiais:** `+Bomba`, `+Alcance`, `+Velocidade`, `Escudo`, `Chute de Bomba`, `Skate Turbo`, `Lança-Chamas`, `Laser`, `Mina Terrestre` e a temida **Caveira / Maldição 💀** (com contágio ao encostar nos amigos!).

### 📱 PC e Celular
* **1 ou 2 Jogadores Offline** no mesmo teclado + Bots com IA (BFS).
* **Controles Touch** automáticos no celular/tablet e **vibração tátil** nas explosões.
* **Áudio 100% Web Audio API:** Efeitos sonoros e música *chiptune* gerados direto no navegador.

---

## 🕹️ Controles

| Jogador | Movimento | Plantar Bomba / Arma |
| :--- | :--- | :--- |
| **Jogador 1 (ou Online)** | `W` `A` `S` `D` ou `Setas` | `Espaço` |
| **Jogador 2 (Local 2P)** | `Setas` | `Enter` |
| **Celular / Tablet** | Botões Direcionais Touch | Botão `💣` |
| **Pausar (Offline)** | `Esc` | — |

---

## 🛠️ Tecnologias Utilizadas

* **Front-end:** HTML5 Canvas 2D, Vanilla JavaScript, Tailwind CSS (CDN), Web Audio API, Socket.IO Client.
* **Back-end:** Node.js, Express, Socket.IO.
* **Deploy:** Pronto para deploy automático no **Render** via Blueprint (`render.yaml`).

---

## 🚀 Como Rodar Localmente

1. Certifique-se de ter o **Node.js 18+** instalado.
2. Na pasta do projeto, instale as dependências e inicie o servidor:
   ```bash
   npm install
   npm start
   ```
3. Abra o navegador em `http://localhost:3000`.

---

## ☁️ Deploy Automático no Render

1. Suba os arquivos (`olha_bomba_desgraca.html`, `server.js`, `package.json`, `render.yaml` e `README.md`) para o seu repositório no GitHub.
2. No [Render](https://render.com), clique em **New + → Blueprint** e conecte este repositório.
3. Clique em **Apply** e compartilhe o link gerado com a galera!

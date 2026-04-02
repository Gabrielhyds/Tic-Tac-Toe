
# ⭕ Velha Nativa
### Multiplayer Real-time com WebSockets Nativo no Node.js

<div className="flex gap-2 mb-6">
  <Badge variant="blue">Node.js</Badge>
  <Badge variant="purple">WebSockets (ws)</Badge>
  <Badge variant="green">Express</Badge>
  <Badge variant="orange">TCP/IP Protocol</Badge>
</div>

O **Velha Nativa** é uma demonstração técnica de como construir sistemas de baixa latência sem depender de abstrações pesadas. Utilizando a biblioteca `ws`, o projeto foca na pureza do protocolo **TCP** para garantir que cada jogada seja entregue com integridade e ordem garantida.

---

## 🧠 Por que WebSockets (TCP) e não UDP?

Diferente de jogos de tiro (FPS) que utilizam UDP para velocidade extrema sacrificando dados, este projeto utiliza **WebSockets sobre TCP**.

<Callout type="check">
  **Confiabilidade:** Cada movimento do tabuleiro é crítico. O TCP garante que, se um pacote de "Jogada" for perdido, ele será retransmitido automaticamente, evitando que o estado do jogo quebre entre os players.
</Callout>

---

## 🛠️ Funcionalidades Principais

* **Salas Dinâmicas:** Criação instantânea de instâncias de jogo baseadas em strings únicas.
* **Gestão de Papéis:** Atribuição automática de Jogador X, Jogador O e modo Espectador.
* **Validação Server-Side:** Toda a lógica de vitória (`checkWinner`) e turnos é processada no servidor para impedir trapaças no cliente.
* **Broadcast Inteligente:** O servidor notifica apenas os membros da sala específica sobre mudanças no tabuleiro.

---

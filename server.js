const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Armazenamento em memória (Estado dos jogos e conexões)
const rooms = {};

// Rota principal: Entrega o HTML do jogo
app.get("/", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tic Tac Toe WebSocket Nativo</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-zinc-900 text-white min-h-screen flex items-center justify-center p-4">
    <div id="setup" class="bg-zinc-800 p-8 rounded-3xl shadow-2xl w-full max-w-sm border border-zinc-700">
        <h1 class="text-2xl font-black mb-6 text-center text-indigo-400 font-serif">VELHA NATIVA</h1>
        <input type="text" id="roomInput" placeholder="Nome da Sala" class="w-full p-4 rounded-xl bg-zinc-900 border border-zinc-700 mb-4 outline-none focus:border-indigo-500 transition-all">
        <button onclick="join()" class="w-full bg-indigo-600 hover:bg-indigo-700 p-4 rounded-xl font-bold transition-all active:scale-95 uppercase tracking-widest">Entrar na Sala</button>
    </div>

    <div id="game" class="hidden w-full max-w-md">
        <div class="flex justify-between items-center mb-6">
            <div>
                <p class="text-xs text-zinc-500 uppercase font-bold">Sala Ativa</p>
                <p id="roomDisplay" class="text-indigo-400 font-bold text-xl"></p>
            </div>
            <div id="status" class="bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold border border-zinc-700">Aguardando...</div>
        </div>

        <div id="board" class="grid grid-cols-3 gap-3 bg-zinc-800 p-3 rounded-2xl border border-zinc-700 shadow-inner">
            <!-- Gerado via JS -->
        </div>

        <div class="mt-8 grid grid-cols-2 gap-4">
            <button onclick="location.reload()" class="bg-zinc-800 border border-zinc-700 p-4 rounded-xl font-bold hover:bg-zinc-700 transition-colors">Sair</button>
            <button onclick="reset()" class="bg-indigo-600 p-4 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/20">Reiniciar</button>
        </div>
    </div>

    <script>
        let socket;
        let mySymbol = null;
        let currentRoom = null;

        function connect() {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            socket = new WebSocket(\`\${protocol}//\${window.location.host}\`);

            socket.onmessage = (event) => {
                const msg = JSON.parse(event.data);
                
                if (msg.type === 'init') {
                    mySymbol = msg.symbol;
                }

                if (msg.type === 'update') {
                    updateBoard(msg.data);
                }
            };

            socket.onclose = () => {
                console.log("Conexão fechada. Tentando reconectar...");
            };
        }

        function join() {
            const room = document.getElementById('roomInput').value.trim();
            if(!room) return;
            currentRoom = room;
            
            // Envia comando de entrada via WebSocket
            socket.send(JSON.stringify({ type: 'join-room', room }));

            document.getElementById('setup').classList.add('hidden');
            document.getElementById('game').classList.remove('hidden');
            document.getElementById('roomDisplay').textContent = room;
        }

        function reset() {
            socket.send(JSON.stringify({ type: 'reset-game', room: currentRoom }));
        }

        function updateBoard(data) {
            const boardDiv = document.getElementById('board');
            const statusDiv = document.getElementById('status');
            boardDiv.innerHTML = '';

            data.board.forEach((cell, i) => {
                const btn = document.createElement('button');
                const isMyTurn = data.turn === mySymbol && !data.winner && !data.draw && data.players.O;
                
                btn.className = \`h-24 sm:h-28 text-5xl font-black rounded-xl transition-all 
                    \${!cell && isMyTurn ? 'bg-zinc-700 hover:bg-zinc-600 cursor-pointer hover:scale-[1.02]' : 'bg-zinc-900 cursor-default'} 
                    \${cell === 'X' ? 'text-indigo-500' : 'text-rose-500'}\`;
                
                btn.textContent = cell || '';
                btn.onclick = () => {
                    if (isMyTurn && !cell) {
                        socket.send(JSON.stringify({ type: 'move', room: currentRoom, index: i }));
                    }
                };
                boardDiv.appendChild(btn);
            });

            if (data.winner) {
                statusDiv.textContent = data.winner === mySymbol ? "VITÓRIA!" : "DERROTA!";
                statusDiv.className = data.winner === mySymbol ? "bg-green-900/30 text-green-400 px-4 py-2 rounded-full text-xs font-bold border border-green-800" : "bg-red-900/30 text-red-400 px-4 py-2 rounded-full text-xs font-bold border border-red-800";
            } else if (data.draw) {
                statusDiv.textContent = "EMPATE";
                statusDiv.className = "bg-zinc-700 px-4 py-2 rounded-full text-xs font-bold border border-zinc-600";
            } else if (!data.players.O) {
                statusDiv.textContent = "AGUARDANDO OPONENTE";
                statusDiv.className = "bg-orange-900/30 text-orange-400 px-4 py-2 rounded-full text-xs font-bold border border-orange-800";
            } else {
                statusDiv.textContent = data.turn === mySymbol ? "SUA VEZ" : "VEZ DO OPONENTE";
                statusDiv.className = "bg-indigo-900/30 text-indigo-400 px-4 py-2 rounded-full text-xs font-bold border border-indigo-800";
            }
        }

        // Inicializa a conexão
        connect();
    </script>
</body>
</html>
    `);
});

// Funções auxiliares para gerenciar as "salas" no WS Nativo
function broadcastToRoom(roomName, message) {
  const game = rooms[roomName];
  if (!game) return;

  const data = JSON.stringify({ type: "update", data: game });
  game.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

wss.on("connection", (ws) => {
  console.log("Nova conexão estabelecida");

  ws.on("message", (message) => {
    const msg = JSON.parse(message);

    if (msg.type === "join-room") {
      const room = msg.room;
      ws.room = room;

      if (!rooms[room]) {
        rooms[room] = {
          board: Array(9).fill(null),
          turn: "X",
          players: { X: ws, O: null },
          clients: [ws],
          winner: null,
          draw: false,
        };
        ws.send(JSON.stringify({ type: "init", symbol: "X" }));
      } else if (!rooms[room].players.O) {
        rooms[room].players.O = ws;
        rooms[room].clients.push(ws);
        ws.send(JSON.stringify({ type: "init", symbol: "O" }));
      } else {
        rooms[room].clients.push(ws);
        ws.send(JSON.stringify({ type: "init", symbol: "spectator" }));
      }

      broadcastToRoom(room);
    }

    if (msg.type === "move") {
      const game = rooms[msg.room];
      if (!game || game.winner || game.draw) return;

      const symbol =
        game.players.X === ws ? "X" : game.players.O === ws ? "O" : null;

      if (symbol && game.turn === symbol && !game.board[msg.index]) {
        game.board[msg.index] = symbol;
        game.winner = checkWinner(game.board);
        game.draw = !game.winner && game.board.every((c) => c !== null);
        game.turn = symbol === "X" ? "O" : "X";
        broadcastToRoom(msg.room);
      }
    }

    if (msg.type === "reset-game") {
      const game = rooms[msg.room];
      if (game) {
        game.board = Array(9).fill(null);
        game.turn = "X";
        game.winner = null;
        game.draw = false;
        broadcastToRoom(msg.room);
      }
    }
  });

  ws.on("close", () => {
    if (ws.room && rooms[ws.room]) {
      // Remove o cliente da lista de transmissão
      rooms[ws.room].clients = rooms[ws.room].clients.filter((c) => c !== ws);
      // Se a sala ficar vazia, deleta para economizar memória
      if (rooms[ws.room].clients.length === 0) {
        delete rooms[ws.room];
      }
    }
    console.log("Cliente desconectado");
  });
});

function checkWinner(b) {
  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (let [a, b_idx, c] of wins) {
    if (b[a] && b[a] === b[b_idx] && b[a] === b[c]) return b[a];
  }
  return null;
}

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log("Para usar esta versão, instale: npm install express ws");
});

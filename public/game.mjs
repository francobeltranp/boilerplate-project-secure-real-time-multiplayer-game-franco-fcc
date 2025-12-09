import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

let player = null;
let players = {};
let collectible = null;

const speed = 5;

socket.on('init', (data) => {
  player = new Player(data.players[data.id]);
  players = {};
  for (let id in data.players) {
    if (id !== data.id) {
      players[id] = new Player(data.players[id]);
    }
  }
  collectible = new Collectible(data.collectible);
});

socket.on('new-player', (playerData) => {
  players[playerData.id] = new Player(playerData);
});

socket.on('update-player', (playerData) => {
  if (playerData.id === player?.id) {
    player.score = playerData.score;
    player.x = playerData.x;
    player.y = playerData.y;
  } else if (players[playerData.id]) {
    players[playerData.id].x = playerData.x;
    players[playerData.id].y = playerData.y;
    players[playerData.id].score = playerData.score;
  }
});

socket.on('update-collectible', (collectibleData) => {
  collectible = new Collectible(collectibleData);
});

socket.on('remove-player', (id) => {
  delete players[id];
});

document.addEventListener('keydown', (e) => {
  if (!player) return;

  let dir = null;
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
    dir = 'up';
  } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
    dir = 'down';
  } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    dir = 'left';
  } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
    dir = 'right';
  }

  if (dir) {
    player.movePlayer(dir, speed);
    socket.emit('move-player', dir, speed);

    if (collectible && player.collision(collectible)) {
      socket.emit('collect-item');
    }
  }
});

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);

  if (collectible) {
    context.fillStyle = 'gold';
    context.fillRect(collectible.x, collectible.y, 30, 30);
  }

  if (player) {
    context.fillStyle = 'blue';
    context.fillRect(player.x, player.y, 30, 30);

    const allPlayers = [player, ...Object.values(players)];
    const rank = player.calculateRank(allPlayers);
    
    context.fillStyle = 'white';
    context.font = '16px Arial';
    context.fillText(`Score: ${player.score}`, 10, 20);
    context.fillText(rank, 10, 40);
  }

  for (let id in players) {
    context.fillStyle = 'red';
    context.fillRect(players[id].x, players[id].y, 30, 30);
  }

  requestAnimationFrame(draw);
}

draw();

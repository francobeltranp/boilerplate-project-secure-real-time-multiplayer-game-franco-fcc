require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();

app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: '*'})); 

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

const io = socket(server);

const Collectible = require('./public/Collectible.mjs');

let players = {};
let collectible = null;

function generateCollectible() {
  return new Collectible({
    x: Math.floor(Math.random() * 580) + 30,
    y: Math.floor(Math.random() * 420) + 30,
    value: 1,
    id: Date.now() + Math.random()
  });
}

collectible = generateCollectible();

io.on('connection', (socket) => {
  console.log('New player connected:', socket.id);

  players[socket.id] = {
    x: Math.floor(Math.random() * 580) + 30,
    y: Math.floor(Math.random() * 420) + 30,
    score: 0,
    id: socket.id
  };

  socket.emit('init', {
    id: socket.id,
    players: players,
    collectible: collectible
  });

  socket.broadcast.emit('new-player', players[socket.id]);

  socket.on('move-player', (dir, speed) => {
    const player = players[socket.id];
    if (!player) return;

    if (dir === 'up' && player.y - speed >= 0) {
      player.y -= speed;
    } else if (dir === 'down' && player.y + speed <= 450) {
      player.y += speed;
    } else if (dir === 'left' && player.x - speed >= 0) {
      player.x -= speed;
    } else if (dir === 'right' && player.x + speed <= 610) {
      player.x += speed;
    }

    io.emit('update-player', player);
  });

  socket.on('collect-item', () => {
    const player = players[socket.id];
    if (!player || !collectible) return;

    const playerSize = 30;
    const itemSize = 30;
    
    const collision = (
      player.x < collectible.x + itemSize &&
      player.x + playerSize > collectible.x &&
      player.y < collectible.y + itemSize &&
      player.y + playerSize > collectible.y
    );

    if (collision) {
      player.score += collectible.value;
      collectible = generateCollectible();
      io.emit('update-collectible', collectible);
      io.emit('update-player', player);
    }
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete players[socket.id];
    io.emit('remove-player', socket.id);
  });
});

module.exports = app; // For testing

class Player {
  constructor({x, y, score, id}) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
  }

  movePlayer(dir, speed) {
    if (dir === 'up') {
      this.y -= speed;
    } else if (dir === 'down') {
      this.y += speed;
    } else if (dir === 'left') {
      this.x -= speed;
    } else if (dir === 'right') {
      this.x += speed;
    }
  }

  collision(item) {
    const playerSize = 30;
    const itemSize = 30;
    
    return (
      this.x < item.x + itemSize &&
      this.x + playerSize > item.x &&
      this.y < item.y + itemSize &&
      this.y + playerSize > item.y
    );
  }

  calculateRank(arr) {
    const sortedPlayers = arr.sort((a, b) => b.score - a.score);
    const rank = sortedPlayers.findIndex(player => player.id === this.id) + 1;
    return `Rank: ${rank}/${arr.length}`;
  }
}

export default Player;

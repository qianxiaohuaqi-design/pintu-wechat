const app = getApp();


Page({
  data: {
    mode: 'casual',
    difficulty: 3,
    imageIdx: 0,
    imageUrl: '',
    board: [],
    positions: [],
    steps: 0,
    time: 0,
    timeStr: '00:00:00',
    timer: null,
    previewMode: false,
    showVictory: false,
    score: 0,
    hintIdx: -1,
    isHintActive: false,
    host: null,
    guest: null,
    totalTiles: 0
  },

  onLoad(options) {
    const difficulty = parseInt(options.difficulty) || 3;
    const mode = options.mode || 'practice';
    
    // 初始化分享朋友圈支持
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
    let imageUrl = 'https://picsum.photos/600/600'; 
    if (options.imageUrl) {
      let rawUrl = decodeURIComponent(options.imageUrl);
      if (rawUrl.startsWith('/images/')) {
        try {
          const fm = wx.getFileSystemManager();
          const base64 = fm.readFileSync(rawUrl, 'base64');
          imageUrl = 'data:image/jpeg;base64,' + base64;
        } catch (e) {
          console.error('Read file error:', e);
          imageUrl = '../..' + rawUrl; // fallback
        }
      } else {
        imageUrl = rawUrl;
      }
    }

    this.setData({
      mode,
      difficulty: difficulty,
      imageIdx: options.imageIdx || 0,
      imageUrl,
      roomId: options.roomId || '',
      role: options.role || ''
    });

    if (mode === 'battle') {
      const db = wx.cloud.database();
      db.collection('rooms').doc(this.data.roomId).get().then(res => {
        const room = res.data;
        this.setData({
          host: room.host,
          guest: room.guest,
          totalTiles: difficulty * difficulty - 1
        });
        this.initGame(room.boardSeed);
        this.startBattleWatch(this.data.roomId);
      });
    } else {
      this.initGame();
    }
  },

  onUnload() {
    this.stopTimer();
    if (this.watcher) {
      this.watcher.close();
    }
  },

  startBattleWatch(roomId) {
    const db = wx.cloud.database();
    this.watcher = db.collection('rooms').doc(roomId).watch({
      onChange: (snapshot) => {
        if (snapshot.docs.length === 0) return;
        const room = snapshot.docs[0];
        
        this.setData({
          host: room.host,
          guest: room.guest
        });
        
        if (room.status === 'finished' && room.winner !== this.data.role) {
          this.stopTimer();
          this.watcher.close();
          wx.showModal({
            title: '对战结束',
            content: '手速慢了！你被对手击败了！',
            showCancel: false,
            success: () => wx.navigateBack()
          });
        }
      },
      onError: console.error
    });
  },

  initGame(boardSeed = null) {
    this.stopTimer();
    const N = this.data.difficulty;
    const total = N * N;
    let board = [];
    let positions = [];

    // Pre-calculate background positions
    for (let i = 0; i < total; i++) {
      if (i === total - 1) {
        positions.push('0 0'); // blank
      } else {
        const x = (i % N) * (100 / (N - 1));
        const y = Math.floor(i / N) * (100 / (N - 1));
        positions.push(`${x}% ${y}%`);
      }
      board.push(i === total - 1 ? null : i);
    }

    // Shuffle
    board = this.shuffleBoard(board, N, boardSeed);

    this.setData({
      board,
      positions,
      steps: 0,
      time: 0,
      timeStr: '00:00:00',
      showVictory: false
    });

    this.startTimer();
  },

  shuffleBoard(board, N, boardSeed) {
    let emptyIdx = N * N - 1;
    let moveStack = [];
    let lastSwap = -1;
    let shuffleMoves = boardSeed ? boardSeed.length : N * N * 10;

    for (let i = 0; i < shuffleMoves; i++) {
      const neighbors = [];
      const row = Math.floor(emptyIdx / N);
      const col = emptyIdx % N;
      if (row > 0) neighbors.push(emptyIdx - N);
      if (row < N - 1) neighbors.push(emptyIdx + N);
      if (col > 0) neighbors.push(emptyIdx - 1);
      if (col < N - 1) neighbors.push(emptyIdx + 1);

      const validNeighbors = neighbors.filter(n => n !== lastSwap);
      const candidates = validNeighbors.length > 0 ? validNeighbors : neighbors;
      
      let randIndex;
      if (boardSeed) {
        randIndex = boardSeed[i] % candidates.length;
      } else {
        randIndex = Math.floor(Math.random() * candidates.length);
      }
      const swapIdx = candidates[randIndex];

      board[emptyIdx] = board[swapIdx];
      board[swapIdx] = null;
      
      moveStack.push(emptyIdx);
      lastSwap = emptyIdx;
      emptyIdx = swapIdx;
    }

    this.setData({ moveStack });
    return board;
  },

  startTimer() {
    this.data.timer = setInterval(() => {
      let t = this.data.time + 1;
      let h = Math.floor(t / 3600).toString().padStart(2, '0');
      let m = Math.floor((t % 3600) / 60).toString().padStart(2, '0');
      let s = (t % 60).toString().padStart(2, '0');
      this.setData({
        time: t,
        timeStr: `${h}:${m}:${s}`
      });
    }, 1000);
  },

  stopTimer() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.data.timer = null;
    }
  },

  touchStartX: 0,
  touchStartY: 0,

  onTouchStart(e) {
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  },

  onTouchMove(e) {},

  onTouchEnd(e) {
    if (this.data.showVictory) return;
    
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const dx = endX - this.touchStartX;
    const dy = endY - this.touchStartY;

    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;

    const N = this.data.difficulty;
    const emptyIdx = this.data.board.indexOf(null);
    const row = Math.floor(emptyIdx / N);
    const col = emptyIdx % N;

    let targetIdx = -1;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0 && col > 0) targetIdx = emptyIdx - 1;
      else if (dx < 0 && col < N - 1) targetIdx = emptyIdx + 1;
    } else {
      if (dy > 0 && row > 0) targetIdx = emptyIdx - N;
      else if (dy < 0 && row < N - 1) targetIdx = emptyIdx + N;
    }

    if (targetIdx !== -1) {
      this.moveTile(targetIdx, emptyIdx);
    }
  },

  moveTile(fromIdx, toIdx) {
    const board = this.data.board;
    board[toIdx] = board[fromIdx];
    board[fromIdx] = null;
    
    let moveStack = this.data.moveStack || [];
    if (moveStack.length > 0 && moveStack[moveStack.length - 1] === fromIdx) {
      moveStack.pop();
    } else {
      moveStack.push(toIdx);
    }
    
    this.setData({
      board,
      steps: this.data.steps + 1,
      moveStack
    });
    
    if (this.data.mode === 'battle') {
      this.syncBattleProgress(board);
    }
    
    this.checkWin();
    if (this.data.isHintActive && !this.data.showVictory) {
      this.calculateHint();
    }
  },

  syncBattleProgress(board) {
    // Throttle progress updates (every 2 steps)
    if (this.data.steps % 2 !== 0) return;
    
    let correctCount = 0;
    for (let i = 0; i < board.length - 1; i++) {
      if (board[i] === i) correctCount++;
    }
    
    const role = this.data.role;
    const updateData = {};
    updateData[`${role}.progress`] = correctCount;
    
    const db = wx.cloud.database();
    db.collection('rooms').doc(this.data.roomId).update({
      data: updateData
    });
  },

  checkWin() {
    const board = this.data.board;
    const total = board.length;
    for (let i = 0; i < total - 1; i++) {
      if (board[i] !== i) return;
    }
    
    this.stopTimer();
    if (this.watcher) this.watcher.close();
    
    if (this.data.mode === 'battle') {
      const role = this.data.role;
      const db = wx.cloud.database();
      const updateData = { status: 'finished', winner: role };
      updateData[`${role}.progress`] = total - 1;
      db.collection('rooms').doc(this.data.roomId).update({
        data: updateData
      });
    }

    if (this.data.mode === 'challenge') {
      const db = wx.cloud.database();
      const userInfo = app.globalData.userInfo || { username: '匿名玩家', avatarUrl: '' };
      const diff = this.data.difficulty;
      
      db.collection('leaderboard').where({
        name: userInfo.username,
        difficulty: diff
      }).get({
        success: res => {
          if (res.data.length > 0) {
            const record = res.data[0];
            // 更新逻辑：用时更短，或者用时相同但步数更少时更新成绩
            const isBetter = this.data.time < record.time || (this.data.time === record.time && this.data.steps < record.steps);
            if (isBetter) {
              db.collection('leaderboard').doc(record._id).update({
                data: {
                  time: this.data.time,
                  timeStr: this.data.timeStr,
                  steps: this.data.steps,
                  avatarUrl: userInfo.avatarUrl || '',
                  createdAt: db.serverDate()
                }
              });
            }
          } else {
            db.collection('leaderboard').add({
              data: {
                name: userInfo.username,
                avatarUrl: userInfo.avatarUrl || '',
                time: this.data.time,
                timeStr: this.data.timeStr,
                steps: this.data.steps,
                difficulty: diff,
                createdAt: db.serverDate()
              }
            });
          }
        },
        fail: console.error
      });
    }

    this.setData({
      showVictory: true,
      isHintActive: false,
      hintIdx: -1
    });
  },

  onShowPoster() {
    const userInfo = app.globalData.userInfo || {};
    this.setData({
      posterVisible: true,
      posterData: {
        avatarUrl: userInfo.avatarUrl || '',
        nickname: userInfo.username || '游客',
        timeStr: this.data.timeStr,
        steps: this.data.steps,
        diff: this.data.difficulty
      }
    });
  },

  onShareAppMessage() {
    return {
      title: `我正在挑战 ${this.data.difficulty}x${this.data.difficulty} 趣味华容道，快来一起玩！`,
      path: `/pages/index/index`
    }
  },

  onShareTimeline() {
    return {
      title: `我正在挑战 ${this.data.difficulty}x${this.data.difficulty} 趣味华容道，你也来试试吧！`
    }
  },

  goBack() {
    wx.navigateBack();
  },

  restartGame() {
    this.initGame();
  },

  startPreview() {
    this.setData({ previewMode: true });
  },

  stopPreview() {
    this.setData({ previewMode: false });
  },

  useHint() {
    if (this.data.showVictory) return;
    const isActive = !this.data.isHintActive;
    this.setData({ isHintActive: isActive });
    if (isActive) {
      this.calculateHint();
    } else {
      this.setData({ hintIdx: -1 });
    }
  },

  calculateHint() {
    if (!this.data.isHintActive || this.data.showVictory) {
      this.setData({ hintIdx: -1 });
      return;
    }
    let moveStack = this.data.moveStack || [];
    if (moveStack.length > 0) {
      this.setData({ hintIdx: moveStack[moveStack.length - 1] });
    } else {
      this.setData({ hintIdx: -1 });
    }
  },

  goLeaderboard() {
    wx.navigateTo({
      url: '/pages/leaderboard/leaderboard'
    });
  }
});
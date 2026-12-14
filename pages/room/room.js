const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    roomId: '',
    roomIdShort: '',
    difficulty: 3,
    isHost: false,
    host: null,
    guest: null,
    watcher: null
  },

  onLoad(options) {
    const userInfo = app.globalData.userInfo;
    if (!userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }

    if (options.roomId) {
      // 作为挑战者加入
      this.setData({ isHost: false });
      this.joinRoom(options.roomId, userInfo);
    } else {
      // 作为房主创建
      this.setData({ 
        isHost: true,
        difficulty: options.difficulty || 3,
        host: { nickname: userInfo.username, avatarUrl: userInfo.avatarUrl }
      });
      this.createRoom(options.difficulty || 3, userInfo);
    }
  },

  onUnload() {
    if (this.data.watcher) {
      this.data.watcher.close();
    }
  },

  createRoom(difficulty, userInfo) {
    wx.showLoading({ title: '创建房间中...' });
    // 生成打乱种子 (简单的0,1,2,3数组)
    const boardSeed = [];
    for (let i = 0; i < 60; i++) {
      boardSeed.push(Math.floor(Math.random() * 4));
    }

    db.collection('rooms').add({
      data: {
        status: 'waiting',
        difficulty: parseInt(difficulty),
        boardSeed: boardSeed,
        host: {
          openid: userInfo.openid || 'host',
          nickname: userInfo.username,
          avatarUrl: userInfo.avatarUrl,
          progress: 0
        },
        guest: null,
        winner: null,
        createTime: db.serverDate()
      }
    }).then(res => {
      wx.hideLoading();
      this.setData({
        roomId: res._id,
        roomIdShort: res._id.slice(-6).toUpperCase(),
        difficulty: difficulty,
        isHost: true,
        host: { nickname: userInfo.username, avatarUrl: userInfo.avatarUrl }
      });
      this.startWatch(res._id);
    }).catch(err => {
      wx.hideLoading();
      console.error('建房失败', err);
      wx.showModal({
        title: '建房失败',
        content: '请检查是否已在云开发控制台创建了 `rooms` 集合，并设置权限为“所有用户可读写”。详细错误：' + err.message,
        showCancel: false
      });
    });
  },

  joinRoom(roomId, userInfo) {
    wx.showLoading({ title: '加入房间中...' });
    
    // 先查询房间是否存在
    db.collection('rooms').doc(roomId).get().then(res => {
      const room = res.data;
      if (room.status !== 'waiting') {
        wx.hideLoading();
        wx.showToast({ title: '房间已在游戏中或已结束', icon: 'none' });
        return;
      }
      
      // 更新房间的 guest 信息
      const _ = db.command;
      db.collection('rooms').doc(roomId).update({
        data: {
          guest: _.set({
            openid: userInfo.openid || 'guest',
            nickname: userInfo.username,
            avatarUrl: userInfo.avatarUrl,
            progress: 0
          })
        }
      }).then(() => {
        wx.hideLoading();
        this.setData({
          roomId: roomId,
          roomIdShort: roomId.slice(-6).toUpperCase(),
          difficulty: room.difficulty,
          isHost: false,
          host: room.host,
          guest: { nickname: userInfo.username, avatarUrl: userInfo.avatarUrl }
        });
        this.startWatch(roomId);
      }).catch(err => {
        wx.hideLoading();
        console.error('加入失败', err);
        wx.showModal({ title: '加入失败', content: err.message, showCancel: false });
      });
    }).catch(err => {
      wx.hideLoading();
      console.error('房间不存在', err);
      wx.showModal({ title: '房间不存在或无权限', content: err.message, showCancel: false });
    });
  },

  startWatch(roomId) {
    const watcher = db.collection('rooms').doc(roomId).watch({
      onChange: (snapshot) => {
        if (snapshot.docs.length === 0) return;
        const room = snapshot.docs[0];
        
        // 如果有客人加入，更新UI
        if (room.guest && !this.data.guest) {
          this.setData({ guest: room.guest });
          if (this.data.isHost) {
            wx.showToast({ title: '对手已加入！', icon: 'success' });
          }
        }
        
        // 如果状态变成 playing，双方进入战场
        if (room.status === 'playing') {
          wx.redirectTo({
            url: `/pages/game/game?mode=battle&roomId=${roomId}&role=${this.data.isHost ? 'host' : 'guest'}&difficulty=${room.difficulty}`
          });
        }
      },
      onError: (err) => {
        console.error('监听房间失败', err);
      }
    });
    this.setData({ watcher });
  },

  startGame() {
    if (!this.data.guest) {
      wx.showToast({ title: '等待对手加入', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '即将开始...' });
    db.collection('rooms').doc(this.data.roomId).update({
      data: { status: 'playing' }
    }).then(() => {
      wx.hideLoading();
      // startWatch 会监听到 status 变为 playing，自动跳转
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '开始失败', icon: 'none' });
    });
  },

  goBack() {
    wx.navigateBack();
  },

  onShareAppMessage() {
    if (!this.data.isHost) return;
    return {
      title: `快来和我单挑 ${this.data.difficulty}x${this.data.difficulty} 趣味华容道！`,
      path: `/pages/room/room?roomId=${this.data.roomId}`
    }
  }
});

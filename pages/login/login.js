const app = getApp()

Page({
  data: {
    avatarUrl: '',
    nickname: ''
  },

  onLoad() {
    // 检查缓存中是否已有数据，如果有可以自动填入
    const savedAvatar = wx.getStorageSync('avatarUrl');
    const savedNickname = wx.getStorageSync('username');
    if (savedAvatar || savedNickname) {
      this.setData({
        avatarUrl: savedAvatar || '',
        nickname: savedNickname || ''
      });
    }
  },

  onShow() {
    if (app.playBGM) {
      app.playBGM();
    }
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    if (avatarUrl) {
      this.setData({ avatarUrl });
    }
  },

  onInputNickname(e) {
    this.setData({ nickname: e.detail.value });
  },

  onStartGame() {
    if (!this.data.avatarUrl) {
      wx.showToast({ title: '请先设置头像', icon: 'none' });
      return;
    }
    if (!this.data.nickname) {
      wx.showToast({ title: '请填写游戏昵称', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '进入大厅...' });
    
    const userInfo = {
      username: this.data.nickname,
      avatarUrl: this.data.avatarUrl,
      isWechat: true
    };

    app.globalData.userInfo = userInfo;
    
    // 覆盖旧账号和缓存，保持极简
    wx.setStorageSync('username', userInfo.username);
    wx.setStorageSync('avatarUrl', userInfo.avatarUrl);
    wx.setStorageSync('userInfo', userInfo);
    wx.removeStorageSync('password'); // 确保清除密码残留

    wx.hideLoading();
    wx.showToast({ title: '登录成功', icon: 'success' });
    setTimeout(() => {
      wx.redirectTo({ url: '/pages/lobby/lobby' });
    }, 1000);
  },

  onGuestLogin() {
    wx.showLoading({ title: '进入大厅...' });
    
    // 生成一个随机游客名称
    const randomId = Math.floor(Math.random() * 9000) + 1000;
    const userInfo = {
      username: `游客${randomId}`,
      avatarUrl: '', // 保持空，游戏内和排行榜会使用默认头像
      isWechat: false,
      isGuest: true
    };

    app.globalData.userInfo = userInfo;
    
    wx.setStorageSync('username', userInfo.username);
    wx.setStorageSync('avatarUrl', userInfo.avatarUrl);
    wx.setStorageSync('userInfo', userInfo);

    wx.hideLoading();
    wx.showToast({ title: '游客登录', icon: 'success' });
    setTimeout(() => {
      wx.redirectTo({ url: '/pages/lobby/lobby' });
    }, 1000);
  }
});
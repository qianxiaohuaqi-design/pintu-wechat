// app.js
App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        // 请在微信开发者工具配置当前项目自己的默认云环境。
        traceUser: true,
      })
    }

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)
    
    // Check if user is logged in
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo;
    }
  },
  globalData: {
    userInfo: null,
    bgm: null,
    isMuted: false
  },
  
  playBGM() {
    if (!this.globalData.bgm) {
      const bgm = wx.createInnerAudioContext();
      bgm.src = 'https://cdn.pixabay.com/audio/2022/12/20/audio_05a936614c.mp3';
      bgm.loop = true;
      
      // 添加容错处理
      bgm.onError((res) => {
        console.error('BGM Error:', res);
      });

      this.globalData.bgm = bgm;
    }
    
    if (!this.globalData.isMuted) {
      this.globalData.bgm.play();
    }
  },

  toggleBGM() {
    this.globalData.isMuted = !this.globalData.isMuted;
    if (this.globalData.bgm) {
      if (this.globalData.isMuted) {
        this.globalData.bgm.pause();
      } else {
        this.globalData.bgm.play();
      }
    }
    return this.globalData.isMuted;
  }
})

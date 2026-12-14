Component({
  data: {
    isMuted: false,
    topPos: 50 // fallback
  },
  
  lifetimes: {
    attached() {
      const app = getApp();
      // 动态获取右上角胶囊的位置，让静音按钮和它水平对齐
      try {
        const rect = wx.getMenuButtonBoundingClientRect();
        this.setData({ 
          topPos: rect.top,
          isMuted: app ? app.globalData.isMuted : false
        });
      } catch (e) {
        this.setData({
          isMuted: app ? app.globalData.isMuted : false
        });
      }
    }
  },

  pageLifetimes: {
    show() {
      const app = getApp();
      // 每次页面展示时同步全局状态
      if (app) {
        this.setData({
          isMuted: app.globalData.isMuted
        });
      }
    }
  },

  methods: {
    onToggle() {
      const app = getApp();
      if (!app) return;
      
      const newMutedState = app.toggleBGM();
      this.setData({ isMuted: newMutedState });
      
      wx.showToast({
        title: newMutedState ? '已静音' : '声音已开启',
        icon: 'none',
        duration: 1000
      });
    }
  }
})

Page({
  data: {
    mode: 'casual', // 'casual' or 'challenge'
    difficulty: 3,  // 3, 4, 5
    showModal: false,
    currentTab: 'system', // 'system' or 'custom'
    selectedImageIdx: 0,
    category: 'cat',
    customImageUrl: '',
    imagePaths: {
      cat: ['/images/cat/cat1/all.jpg', '/images/cat/cat2/all.jpg', '/images/cat/cat3/all.jpg'],
      dog: ['/images/dog/dog1/all.jpg', '/images/dog/dog2/all.jpg', '/images/dog/dog3/all.jpg'],
      emoji: ['/images/emoji/emoji1/all.jpg', '/images/emoji/emoji2/all.jpg', '/images/emoji/emoji3/all.jpg']
    }
  },

  onShow() {
    const app = getApp();
    if (app.playBGM) {
      app.playBGM();
    }
  },
  goBack() {
    wx.redirectTo({
      url: '/pages/login/login'
    });
  },

  goLeaderboard() {
    wx.navigateTo({
      url: '/pages/leaderboard/leaderboard'
    });
  },

  selectMode(e) {
    this.setData({
      mode: e.currentTarget.dataset.mode
    });
  },

  selectDifficulty(e) {
    this.setData({
      difficulty: parseInt(e.currentTarget.dataset.diff)
    });
  },

  showImageModal() {
    this.setData({ showModal: true });
  },

  hideImageModal() {
    this.setData({ showModal: false });
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab });
  },

  chooseCustomImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ customImageUrl: res.tempFiles[0].tempFilePath });
      }
    });
  },

  switchCategory(e) {
    const cat = e.currentTarget.dataset.cat;
    this.setData({
      category: cat,
      selectedImageIdx: 0 // Reset selection when category changes
    });
  },

  selectImage(e) {
    this.setData({
      selectedImageIdx: e.currentTarget.dataset.idx
    });
  },

  confirmImage() {
    if (this.data.currentTab === 'custom' && !this.data.customImageUrl) {
      wx.showToast({ title: '请先选择一张图片', icon: 'none' });
      return;
    }
    this.setData({ showModal: false });
  },

  stopProp() {
    // Prevent tap on modal content from closing it
  },

  createBattleRoom() {
    wx.navigateTo({
      url: `/pages/room/room?difficulty=${this.data.difficulty}`
    });
  },

  startGame() {
    let finalImageUrl = '';
    if (this.data.currentTab === 'system') {
      finalImageUrl = this.data.imagePaths[this.data.category][this.data.selectedImageIdx];
    } else {
      if (!this.data.customImageUrl) {
        wx.showToast({ title: '请先在换图里选择自定义图片', icon: 'none' });
        return;
      }
      finalImageUrl = this.data.customImageUrl;
    }
    
    wx.navigateTo({
      url: `/pages/game/game?mode=${this.data.mode}&difficulty=${this.data.difficulty}&imageUrl=${encodeURIComponent(finalImageUrl)}`
    });
  }
});
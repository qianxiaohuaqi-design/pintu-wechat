Page({
  data: {
    currentDiff: 4,
    rankList: []
  },

  onLoad() {
    this.fetchLeaderboard(this.data.currentDiff);
  },

  goBack() {
    wx.navigateBack();
  },

  switchDiff(e) {
    const diff = parseInt(e.currentTarget.dataset.diff);
    this.setData({ currentDiff: diff });
    this.fetchLeaderboard(diff);
  },

  fetchLeaderboard(diff) {
    wx.showLoading({ title: '加载中...' });
    const db = wx.cloud.database();
    
    db.collection('leaderboard').where({
      difficulty: diff
    })
    .orderBy('time', 'asc')
    .orderBy('steps', 'asc')
    .limit(20)
    .get({
      success: res => {
        wx.hideLoading();
        this.setData({ rankList: res.data });
      },
      fail: err => {
        wx.hideLoading();
        wx.showToast({ title: '获取排行失败', icon: 'none' });
        console.error('Leaderboard query error:', err);
      }
    });
  }
});
const posterMaker = require('../../utils/posterMaker.js');

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false,
      observer(newVal) {
        if (newVal) {
          this.setData({ posterImagePath: '' });
          setTimeout(() => {
            this.generatePoster();
          }, 100);
        }
      }
    },
    posterData: {
      type: Object,
      value: {}
    }
  },

  data: {
    posterImagePath: ''
  },

  methods: {
    onClose() {
      this.setData({ visible: false });
    },
    onCatch() {
      // 阻止冒泡
    },
    
    generatePoster() {
      const query = this.createSelectorQuery();
      query.select('#posterCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res[0]) {
            console.error('Canvas node not found');
            return;
          }
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');
          
          const width = 300;
          const height = 400;
          // 设备像素比
          const dpr = wx.getSystemInfoSync().pixelRatio;
          canvas.width = width * dpr;
          canvas.height = height * dpr;
          ctx.scale(dpr, dpr);
          
          const options = {
            width,
            height,
            ...this.data.posterData
          };

          posterMaker.drawPoster(canvas, ctx, options).then(() => {
            wx.canvasToTempFilePath({
              canvas,
              success: (res) => {
                this.setData({ posterImagePath: res.tempFilePath });
              },
              fail: (err) => {
                console.error('canvasToTempFilePath fail', err);
              }
            });
          });
        });
    },

    onSaveImage() {
      if (!this.data.posterImagePath) return;
      wx.saveImageToPhotosAlbum({
        filePath: this.data.posterImagePath,
        success: () => {
          wx.showToast({ title: '保存成功', icon: 'success' });
        },
        fail: (err) => {
          if (err.errMsg.includes('auth deny')) {
            wx.showModal({
              title: '提示',
              content: '需要授权相册权限才能保存海报',
              success(res) {
                if (res.confirm) {
                  wx.openSetting();
                }
              }
            });
          }
        }
      });
    }
  }
});

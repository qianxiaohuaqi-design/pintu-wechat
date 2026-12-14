// utils/posterMaker.js

/**
 * 绘制战绩海报
 * @param {Object} canvas canvas原生节点
 * @param {Object} ctx canvas 2D 上下文
 * @param {Object} options 配置项 (width, height, avatarUrl, nickname, time, steps)
 * @returns {Promise<void>}
 */
function drawPoster(canvas, ctx, options) {
  return new Promise((resolve, reject) => {
    const { width, height, avatarUrl, nickname, timeStr, steps, diff } = options;

    // 1. 绘制背景
    ctx.fillStyle = '#ffebf0'; // 浅粉色背景
    ctx.fillRect(0, 0, width, height);

    // 2. 绘制顶部标题装饰
    ctx.fillStyle = '#ff6b9d';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('拼图挑战战绩', width / 2, 50);

    ctx.fillStyle = '#c94c7b';
    ctx.font = '16px sans-serif';
    ctx.fillText(`挑战模式: ${diff}x${diff}`, width / 2, 80);

    // 3. 绘制成绩信息框
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(255, 107, 157, 0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.roundRect(30, 110, width - 60, 150, 10);
    ctx.fill();
    ctx.shadowColor = 'transparent'; // 恢复阴影

    // 绘制玩家昵称
    ctx.fillStyle = '#333333';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(nickname || '神秘玩家', width / 2, 140);

    // 绘制时间和步数
    ctx.fillStyle = '#ff6b9d';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(timeStr, width / 2 - 60, 200);
    
    ctx.fillStyle = '#666666';
    ctx.font = '14px sans-serif';
    ctx.fillText('用时', width / 2 - 60, 225);

    ctx.fillStyle = '#ff6b9d';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(steps, width / 2 + 60, 200);
    
    ctx.fillStyle = '#666666';
    ctx.font = '14px sans-serif';
    ctx.fillText('步数', width / 2 + 60, 225);

    // 4. 绘制底部标语
    ctx.fillStyle = '#c94c7b';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('快来微信小程序挑战我的记录吧！', width / 2, 320);

    // 5. 尝试加载并绘制头像 (异步)
    if (avatarUrl) {
      const img = canvas.createImage();
      img.src = avatarUrl;
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(width / 2, 110, 30, 0, 2 * Math.PI);
        ctx.clip();
        ctx.drawImage(img, width / 2 - 30, 80, 60, 60);
        ctx.restore();
        resolve();
      };
      img.onerror = () => {
        // 头像加载失败也继续
        resolve();
      };
    } else {
      resolve();
    }
  });
}

// polyfill for CanvasRenderingContext2D.roundRect
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  }
}

module.exports = {
  drawPoster
};

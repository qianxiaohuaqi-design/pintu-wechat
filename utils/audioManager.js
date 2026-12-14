// utils/audioManager.js

let slideAudio = null;
let winAudio = null;

function init() {
  if (slideAudio) return; // Already initialized

  slideAudio = wx.createInnerAudioContext();
  slideAudio.src = '/audio/slide.wav';
  
  winAudio = wx.createInnerAudioContext();
  winAudio.src = '/audio/win.wav';
}

function playSlide() {
  if (!slideAudio) init();
  slideAudio.stop();
  slideAudio.play();
  
  // 原生震动反馈 (需要手机支持)
  wx.vibrateShort({
    type: 'medium'
  });
}

function playWin() {
  if (!winAudio) init();
  winAudio.stop();
  winAudio.play();
  
  // 胜利强震动
  wx.vibrateLong();
}

module.exports = {
  init,
  playSlide,
  playWin
};

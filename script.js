(() => {
  "use strict";

  const video = document.querySelector("#video");
  const canvas = document.querySelector("#canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const startBtn = document.querySelector("#startBtn");
  const stopBtn = document.querySelector("#stopBtn");
  const captureBtn = document.querySelector("#captureBtn");
  const speakBtn = document.querySelector("#speakBtn");
  const voiceToggle = document.querySelector("#voiceToggle");
  const statusEl = document.querySelector("#status");
  const placeholder = document.querySelector("#placeholder");
  const aimFrame = document.querySelector("#aimFrame");
  const liveIndicator = document.querySelector("#liveIndicator");
  const swatch = document.querySelector("#swatch");
  const colorNameEl = document.querySelector("#colorName");
  const colorValues = document.querySelector("#colorValues");

  let stream = null;
  let voiceEnabled = true;
  let latestColor = null;
  let lastAutoSpokenName = "";
  let lastAutoSpokenAt = 0;
  let rafId = null;
  let isRunning = false;

  // 代表性顏色參考值；此方法是近似分類，不是 AI 或精準布料辨識。
  const palette = [
    ["紅色", 210, 35, 45], ["深紅色", 120, 20, 35], ["橘色", 240, 125, 30],
    ["黃色", 245, 220, 45], ["米色", 220, 205, 170], ["棕色", 125, 78, 45],
    ["咖啡色", 90, 55, 35], ["綠色", 45, 145, 75], ["淺綠色", 135, 195, 115],
    ["藍色", 45, 100, 205], ["深藍色", 25, 45, 115], ["淺藍色", 130, 190, 225],
    ["紫色", 130, 70, 165], ["粉紅色", 235, 145, 170], ["桃紅色", 210, 65, 125]
  ];

  
function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;

  if (delta !== 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }

  if (h < 0) h += 360;

  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

function classifyColor(r, g, b) {
  const { h, s, v } = rgbToHsv(r, g, b);

  // 黑、白、灰色判斷
  if (v < 0.13) return "黑色";

  if (s < 0.14) {
    if (v > 0.90) return "白色";
    if (v > 0.68) return "淺灰色";
    if (v < 0.34) return "深灰色";
    return "灰色";
  }

  // 棕色、咖啡色
  if (h >= 12 && h < 48 && v < 0.58) {
    return v < 0.34 ? "咖啡色" : "棕色";
  }

  let name;

  // 依照 HSV 色相分類
  if (h >= 345 || h < 12) name = "紅色";
  else if (h < 40) name = "橘色";
  else if (h < 68) name = "黃色";
  else if (h < 155) name = "綠色";
  else if (h < 195) name = "淺藍色";
  else if (h < 255) name = "藍色";
  else if (h < 290) name = "紫色";
  else if (h < 345) name = "粉紅色";

  // 米色
  if (h >= 25 && h < 58 && s < 0.38 && v > 0.62) {
    return "米色";
  }

  // 藍色深淺
  if (name === "藍色" && v > 0.72 && s < 0.58) {
    return "淺藍色";
  }

  if (name === "藍色" && v < 0.42) {
    return "深藍色";
  }

  // 綠色深淺
  if (name === "綠色" && v > 0.72 && s < 0.58) {
    return "淺綠色";
  }

  if (name === "紅色" && v < 0.42) {
    return "深紅色";
  }

  if (name === "橘色" && v < 0.68) {
    return "棕色";
  }

  return name || "未知顏色";
}


    let closestName = "未知顏色";
    let closestDistance = Infinity;
    for (const [name, pr, pg, pb] of palette) {
      const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (distance < closestDistance) {
        closestDistance = distance;
        closestName = name;
      }
    }
    return closestName;
  }

  function speak(message) {
    if (!voiceEnabled) return;
    if (!("speechSynthesis" in window)) {
      statusEl.textContent = "此瀏覽器不支援語音播報。";
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "zh-TW";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function showColor(r, g, b, allowAutoSpeech = false) {
    const name = classifyColor(r, g, b);
    const hex = "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    latestColor = { name, r, g, b, hex };

    colorNameEl.textContent = name;
    colorValues.innerHTML = `RGB：${r}, ${g}, ${b}<br>HEX：${hex}`;
    swatch.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
    speakBtn.disabled = false;

    const now = Date.now();
    if (allowAutoSpeech && name !== lastAutoSpokenName && now - lastAutoSpokenAt > 3000) {
      speak(`目前辨識到${name}`);
      lastAutoSpokenName = name;
      lastAutoSpokenAt = now;
    }
  }

  function readCenterColor() {
    if (!isRunning || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) return;

   
    // 從影像中央取樣，使用中位數減少背景與雜訊影響
    const sampleSize = Math.max(
      12,
      Math.floor(Math.min(width, height) * 0.10)
    );

    const x = Math.floor((width - sampleSize) / 2);
    const y = Math.floor((height - sampleSize) / 2);

    canvas.width = 32;
    canvas.height = 32;

    ctx.drawImage(
      video,
      x, y,
      sampleSize, sampleSize,
      0, 0,
      32, 32
    );

    const pixels = ctx.getImageData(0, 0, 32, 32).data;

    const reds = [];
    const greens = [];
    const blues = [];

    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 200) continue;

      reds.push(pixels[i]);
      greens.push(pixels[i + 1]);
      blues.push(pixels[i + 2]);
    }

    function median(values) {
      if (!values.length) return 0;

      values.sort((a, b) => a - b);

      const mid = Math.floor(values.length / 2);

      return values.length % 2
        ? values[mid]
        : Math.round((values[mid - 1] + values[mid]) / 2);
    }

    showColor(
      median(reds),
      median(greens),
      median(blues),
      true
    );

    rafId = requestAnimationFrame(readCenterColor);
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = "無法使用相機。請以 HTTPS 網址開啟，並使用較新的手機瀏覽器。";
      return;
    }

    startBtn.disabled = true;
    statusEl.textContent = "正在請求相機權限……";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      video.srcObject = stream;
      await video.play();
      isRunning = true;
      placeholder.hidden = true;
      aimFrame.style.display = "block";
      stopBtn.disabled = false;
      captureBtn.disabled = false;
      liveIndicator.textContent = "辨識中";
      liveIndicator.classList.add("active");
      statusEl.textContent = "相機已啟動。請將衣物放在中央框內。";
      readCenterColor();
    } catch (error) {
      startBtn.disabled = false;
      const messages = {
        NotAllowedError: "相機權限遭拒。請在 Chrome 網站設定中允許使用相機。",
        NotFoundError: "找不到相機裝置。",
        NotReadableError: "相機可能正被其他應用程式使用，請關閉其他相機程式後重試。",
        OverconstrainedError: "相機不支援目前設定，請重試或更換裝置。"
      };
      statusEl.textContent = messages[error.name] || `無法開啟相機：${error.message || "未知錯誤"}`;
    }
  }

  function stopCamera() {
    isRunning = false;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    placeholder.hidden = false;
    aimFrame.style.display = "none";
    startBtn.disabled = false;
    stopBtn.disabled = true;
    captureBtn.disabled = true;
    liveIndicator.textContent = "尚未啟動";
    liveIndicator.classList.remove("active");
    statusEl.textContent = "相機已關閉。";
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  startBtn.addEventListener("click", startCamera);
  stopBtn.addEventListener("click", stopCamera);

  captureBtn.addEventListener("click", () => {
    if (!latestColor) {
      statusEl.textContent = "目前尚未取得顏色，請稍候再試。";
      return;
    }
    statusEl.textContent = `已讀取顏色：${latestColor.name}（${latestColor.hex}）`;
    speak(`辨識結果是${latestColor.name}`);
  });

  speakBtn.addEventListener("click", () => {
    if (latestColor) {
      speak(`目前辨識到${latestColor.name}，RGB 數值是 ${latestColor.r}、${latestColor.g}、${latestColor.b}`);
    }
  });

  voiceToggle.addEventListener("click", () => {
    voiceEnabled = !voiceEnabled;
    voiceToggle.textContent = `語音播報：${voiceEnabled ? "開啟" : "關閉"}`;
    voiceToggle.setAttribute("aria-pressed", String(voiceEnabled));
    if (!voiceEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (voiceEnabled && latestColor) speak(`語音播報已開啟，目前顏色是${latestColor.name}`);
  });

  window.addEventListener("pagehide", stopCamera);
})();

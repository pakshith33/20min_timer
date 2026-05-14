const intervalsInSeconds = [390, 180, 210, 330];
const totalDurationSeconds = intervalsInSeconds.reduce((sum, value) => sum + value, 0);

const segmentPosition = document.getElementById("segmentPosition");
const segmentDuration = document.getElementById("segmentDuration");
const remainingTime = document.getElementById("remainingTime");
const overallProgress = document.getElementById("overallProgress");
const elapsedTime = document.getElementById("elapsedTime");
const statusText = document.getElementById("statusText");

const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const resetButton = document.getElementById("resetButton");

let currentIntervalIndex = 0;
let remainingSeconds = intervalsInSeconds[0];
let elapsedSeconds = 0;
let isRunning = false;
let tickInterval = null;

let audioContext = null;
let audioUnlocked = false;

function formatMinutesSeconds(seconds, padMinutes = false) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const minuteText = padMinutes ? String(minutes).padStart(2, "0") : String(minutes);
  const secondText = String(secs).padStart(2, "0");
  return `${minuteText}:${secondText}`;
}

function updateDisplay() {
  segmentPosition.textContent = `${currentIntervalIndex + 1} / ${intervalsInSeconds.length}`;
  segmentDuration.textContent = formatMinutesSeconds(intervalsInSeconds[currentIntervalIndex]);
  remainingTime.textContent = formatMinutesSeconds(remainingSeconds, true);
  elapsedTime.textContent = `Elapsed: ${formatMinutesSeconds(elapsedSeconds, true)} / ${formatMinutesSeconds(totalDurationSeconds, true)}`;

  const progressPercent = (elapsedSeconds / totalDurationSeconds) * 100;
  overallProgress.style.width = `${Math.max(0, Math.min(100, progressPercent))}%`;
}

function setStatus(message) {
  statusText.textContent = message;
}

function initializeAudio() {
  if (audioUnlocked) {
    return;
  }

  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    setStatus("Timer running (audio not supported in this browser)");
    audioUnlocked = true;
    return;
  }

  audioContext = new Context();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  audioUnlocked = true;
}

function buzz(duration = 0.25, frequency = 880) {
  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + duration);
}

function stopTicking() {
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
  isRunning = false;
}

function finishTimer() {
  stopTicking();
  elapsedSeconds = totalDurationSeconds;
  remainingSeconds = 0;
  updateDisplay();
  buzz(0.45, 1040);
  setStatus("Complete: interval cycle finished");
}

function advanceSegment() {
  buzz();

  currentIntervalIndex += 1;
  if (currentIntervalIndex >= intervalsInSeconds.length) {
    finishTimer();
    return;
  }

  remainingSeconds = intervalsInSeconds[currentIntervalIndex];
  setStatus(`Segment ${currentIntervalIndex + 1} started`);
}

function tick() {
  if (!isRunning) {
    return;
  }

  if (elapsedSeconds >= totalDurationSeconds) {
    finishTimer();
    return;
  }

  remainingSeconds -= 1;
  elapsedSeconds += 1;

  if (remainingSeconds <= 0) {
    advanceSegment();
  }

  updateDisplay();
}

function startTimer() {
  if (isRunning) {
    return;
  }

  initializeAudio();
  isRunning = true;
  if (!tickInterval) {
    tickInterval = setInterval(tick, 1000);
  }
  setStatus(`Running segment ${currentIntervalIndex + 1}`);
}

function pauseTimer() {
  if (!isRunning) {
    return;
  }

  stopTicking();
  setStatus("Paused");
}

function resetTimer() {
  stopTicking();
  currentIntervalIndex = 0;
  remainingSeconds = intervalsInSeconds[0];
  elapsedSeconds = 0;
  updateDisplay();
  setStatus("Ready to start");
}

startButton.addEventListener("click", startTimer);
pauseButton.addEventListener("click", pauseTimer);
resetButton.addEventListener("click", resetTimer);

updateDisplay();

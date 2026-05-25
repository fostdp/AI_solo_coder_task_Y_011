import { ElectronTransferChain } from './electron-statemachine.js';

export class PhotosynthesisSimulation {
  constructor() {
    this.simCanvas = document.getElementById('simulationCanvas');
    this.simCtx = this.simCanvas.getContext('2d');
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.isRunning = false;
    this.lightIntensity = 50;
    this.wavelength = 500;
    
    this.completedCount = 0;
    this.photonCount = 0;
    this.debugLogs = [];

    this.electronChain = new ElectronTransferChain(this.simCanvas, {
      membraneY: this.simCanvas.height * 0.4,
      psIIX: this.simCanvas.width * 0.25,
      cytochromeX: this.simCanvas.width * 0.5,
      psIX: this.simCanvas.width * 0.75,
      nadpY: this.simCanvas.height * 0.2
    });

    this.electronChain.onElectronCreated(e => this.logDebug(`CREATED: Electron #${e.id}`));
    this.electronChain.onElectronComplete(e => {
      this.completedCount++;
      this.logDebug(`COMPLETED: Electron #${e.id} finished transfer`);
    });

    this.photons = [];
    this.setupControls();
    this.animate();
  }

  resizeCanvas() {
    const rect = this.simCanvas.parentElement.getBoundingClientRect();
    this.simCanvas.width = rect.width - 30;
    this.simCanvas.height = 350;
    
    if (this.electronChain) {
      this.electronChain.updateAnimatorConfig({
        membraneY: this.simCanvas.height * 0.4,
        psIIX: this.simCanvas.width * 0.25,
        cytochromeX: this.simCanvas.width * 0.5,
        psIX: this.simCanvas.width * 0.75,
        nadpY: this.simCanvas.height * 0.2
      });
    }
  }

  setupControls() {
    const lightSlider = document.getElementById('lightIntensity');
    const wavelengthSlider = document.getElementById('wavelength');

    lightSlider.addEventListener('input', (e) => {
      this.lightIntensity = parseInt(e.target.value);
      document.getElementById('lightIntensityValue').textContent = this.lightIntensity + '%';
    });

    wavelengthSlider.addEventListener('input', (e) => {
      this.wavelength = parseInt(e.target.value);
      document.getElementById('wavelengthValue').textContent = this.wavelength + ' nm';
    });

    document.getElementById('startBtn').addEventListener('click', () => this.start());
    document.getElementById('pauseBtn').addEventListener('click', () => this.pause());
    document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    document.getElementById('singleBtn').addEventListener('click', () => this.singleExcite());
  }

  getWavelengthEfficiency() {
    if (this.wavelength >= 420 && this.wavelength <= 480) return 0.9;
    if (this.wavelength >= 630 && this.wavelength <= 680) return 0.85;
    if (this.wavelength >= 500 && this.wavelength <= 600) return 0.2;
    return 0.1;
  }

  wavelengthToColor() {
    const w = this.wavelength;
    if (w < 440) return `rgb(${Math.round((440 - w) / 40 * 255)}, 0, 255)`;
    else if (w < 490) return 'rgb(0, 0, 255)';
    else if (w < 510) return 'rgb(0, 255, 255)';
    else if (w < 580) return 'rgb(0, 255, 0)';
    else if (w < 640) return 'rgb(255, 255, 0)';
    else return 'rgb(255, 0, 0)';
  }

  start() {
    this.isRunning = true;
    this.logDebug('SYSTEM: Simulation started');
  }

  pause() {
    this.isRunning = false;
    this.logDebug('SYSTEM: Simulation paused');
  }

  reset() {
    this.isRunning = false;
    this.electronChain.reset();
    this.photons = [];
    this.completedCount = 0;
    this.photonCount = 0;
    this.logDebug('SYSTEM: Simulation reset');
    this.updateStats();
  }

  singleExcite() {
    const e = this.electronChain.exciteElectronAtPSII();
    if (e) {
      this.logDebug(`MANUAL: Excited Electron #${e.id} at PSII`);
      this.photonCount++;
    }
  }

  generatePhotons() {
    if (this.lightIntensity <= 0) return;
    
    const efficiency = this.getWavelengthEfficiency();
    const photonCount = Math.floor(this.lightIntensity * efficiency * 0.05);
    
    for (let i = 0; i < photonCount; i++) {
      if (Math.random() < 0.3) {
        this.photons.push({
          x: Math.random() * this.simCanvas.width,
          y: 0,
          targetY: this.simCanvas.height * 0.4,
          speed: 3 + Math.random() * 2,
          color: this.wavelengthToColor(),
          absorbed: false
        });
      }
    }
  }

  updatePhotons() {
    for (let i = this.photons.length - 1; i >= 0; i--) {
      const photon = this.photons[i];
      photon.y += photon.speed;

      if (photon.y >= photon.targetY && !photon.absorbed) {
        photon.absorbed = true;
        this.photonCount++;

        const psIIX = this.simCanvas.width * 0.25;
        const psIX = this.simCanvas.width * 0.75;

        if (Math.abs(photon.x - psIIX) < 80) {
          const e = this.electronChain.exciteElectronAtPSII();
          if (e) this.logDebug(`PSII: Electron #${e.id} excited by photon`);
        } else if (Math.abs(photon.x - psIX) < 80) {
          const e = this.electronChain.exciteElectronAtPSI();
          if (e) this.logDebug(`PSI: Electron #${e.id} excited by photon`);
        }
      }

      if (photon.y > this.simCanvas.height || photon.absorbed) {
        this.photons.splice(i, 1);
      }
    }
  }

  drawMembrane() {
    const ctx = this.simCtx;
    const y = this.simCanvas.height * 0.4;

    const gradient = ctx.createLinearGradient(0, y - 20, 0, y + 20);
    gradient.addColorStop(0, 'rgba(255, 140, 0, 0.3)');
    gradient.addColorStop(0.5, 'rgba(255, 200, 100, 0.6)');
    gradient.addColorStop(1, 'rgba(255, 140, 0, 0.3)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, y - 20, this.simCanvas.width, 40);

    ctx.strokeStyle = 'rgba(255, 220, 150, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y - 20);
    ctx.lineTo(this.simCanvas.width, y - 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, y + 20);
    ctx.lineTo(this.simCanvas.width, y + 20);
    ctx.stroke();
  }

  drawPSComplex(name, x, color) {
    const ctx = this.simCtx;
    const y = this.simCanvas.height * 0.4;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(name, x, y + 5);
  }

  drawPhotons() {
    const ctx = this.simCtx;
    for (const photon of this.photons) {
      ctx.fillStyle = photon.color;
      ctx.shadowColor = photon.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(photon.x, photon.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  updateStats() {
    const stats = this.electronChain.getElectronStats();
    document.getElementById('activeElectrons').textContent = stats.active;
    document.getElementById('completedElectrons').textContent = this.completedCount;
    document.getElementById('atPSII').textContent = stats.byState.at_psii + stats.byState.to_cytochrome;
    document.getElementById('atPSI').textContent = stats.byState.at_psi;
  }

  logDebug(message) {
    const time = new Date().toLocaleTimeString();
    this.debugLogs.unshift(`[${time}] ${message}`);
    if (this.debugLogs.length > 30) this.debugLogs.pop();
    
    const container = document.getElementById('debugOutput');
    if (container) {
      container.innerHTML = this.debugLogs.map(log => 
        `<div class="debug-line">${log}</div>`
      ).join('');
    }
  }

  animate() {
    this.simCtx.clearRect(0, 0, this.simCanvas.width, this.simCanvas.height);

    this.drawMembrane();
    this.drawPSComplex('PSII', this.simCanvas.width * 0.25, '#4CAF50');
    this.drawPSComplex('Cyt', this.simCanvas.width * 0.5, '#9C27B0');
    this.drawPSComplex('PSI', this.simCanvas.width * 0.75, '#FF9800');

    if (this.isRunning) {
      this.generatePhotons();
      this.updatePhotons();
      this.electronChain.update(1);
      this.updateStats();
    }

    this.drawPhotons();
    this.electronChain.draw(true);

    requestAnimationFrame(() => this.animate());
  }
}

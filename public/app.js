class PhotosynthesisSimulation {
    constructor() {
        this.simCanvas = document.getElementById('simulationCanvas');
        this.simCtx = this.simCanvas.getContext('2d');
        this.chartCanvas = document.getElementById('chartCanvas');
        this.chartCtx = this.chartCanvas.getContext('2d');
        
        this.resizeCanvases();
        window.addEventListener('resize', () => this.resizeCanvases());
        
        this.isRunning = false;
        this.lightIntensity = 50;
        this.wavelength = 500;
        
        this.photons = [];
        this.electrons = [];
        this.protons = [];
        this.oxygenBubbles = [];
        this.atpMolecules = [];
        
        this.oxygenRate = 0;
        this.atpRate = 0;
        this.electronRate = 0;
        this.photonCount = 0;
        this.rateHistory = [];
        
        this.ps2State = 'rest';
        this.ps1State = 'rest';
        
        this.setupControls();
        this.loadRecords();
        this.animate();
    }
    
    resizeCanvases() {
        const simRect = this.simCanvas.parentElement.getBoundingClientRect();
        this.simCanvas.width = simRect.width - 30;
        this.simCanvas.height = 400;
        
        const chartRect = this.chartCanvas.parentElement.getBoundingClientRect();
        this.chartCanvas.width = chartRect.width - 30;
        this.chartCanvas.height = 200;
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
        document.getElementById('recordBtn').addEventListener('click', () => this.saveRecord());
    }
    
    getWavelengthEfficiency() {
        if (this.wavelength >= 420 && this.wavelength <= 480) {
            return 0.9;
        } else if (this.wavelength >= 630 && this.wavelength <= 680) {
            return 0.85;
        } else if (this.wavelength >= 500 && this.wavelength <= 600) {
            return 0.2;
        } else {
            return 0.1;
        }
    }

    getPS2ExcitationRatio() {
        const w = this.wavelength;
        if (w >= 640 && w <= 690) {
            return 0.7;
        } else if (w >= 420 && w <= 480) {
            return 0.55;
        } else {
            return 0.5;
        }
    }

    getPS1ExcitationRatio() {
        const w = this.wavelength;
        if (w >= 680 && w <= 720) {
            return 0.75;
        } else if (w >= 420 && w <= 480) {
            return 0.5;
        } else {
            return 0.45;
        }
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
    }
    
    pause() {
        this.isRunning = false;
    }
    
    reset() {
        this.isRunning = false;
        this.photons = [];
        this.electrons = [];
        this.protons = [];
        this.oxygenBubbles = [];
        this.atpMolecules = [];
        this.oxygenRate = 0;
        this.atpRate = 0;
        this.electronRate = 0;
        this.photonCount = 0;
        this.rateHistory = [];
        this.ps2State = 'rest';
        this.ps1State = 'rest';
        this.updateStats();
    }
    
    generatePhotons() {
        if (this.lightIntensity <= 0) return;
        
        const efficiency = this.getWavelengthEfficiency();
        const photonCount = Math.floor(this.lightIntensity * efficiency * 0.1);
        
        for (let i = 0; i < photonCount; i++) {
            if (Math.random() < 0.3) {
                this.photons.push({
                    x: Math.random() * this.simCanvas.width,
                    y: 0,
                    targetY: this.simCanvas.height * 0.4,
                    speed: 2 + Math.random() * 2,
                    color: this.wavelengthToColor(),
                    active: true
                });
            }
        }
    }
    
    updatePhotons() {
        for (let i = this.photons.length - 1; i >= 0; i--) {
            const photon = this.photons[i];
            photon.y += photon.speed;
            
            if (photon.y >= photon.targetY && photon.active) {
                photon.active = false;
                this.photonCount++;
                
                const ps2X = this.simCanvas.width * 0.25;
                const ps1X = this.simCanvas.width * 0.75;
                
                const ps2Ratio = this.getPS2ExcitationRatio();
                const ps1Ratio = this.getPS1ExcitationRatio();
                
                if (Math.abs(photon.x - ps2X) < 80) {
                    if (Math.random() < ps2Ratio) {
                        this.ps2State = 'excited';
                        this.exciteElectronFromPS2();
                    }
                } else if (Math.abs(photon.x - ps1X) < 80) {
                    if (Math.random() < ps1Ratio) {
                        this.ps1State = 'excited';
                        this.exciteElectronFromPS1();
                    }
                }
            }
            
            if (photon.y > this.simCanvas.height || !photon.active) {
                this.photons.splice(i, 1);
            }
        }
    }
    
    exciteElectronFromPS2() {
        const ps2X = this.simCanvas.width * 0.25;
        const membraneY = this.simCanvas.height * 0.4;
        
        for (let i = 0; i < 2; i++) {
            this.electrons.push({
                x: ps2X,
                y: membraneY,
                stage: 'ps2_to_cyto',
                speed: 1.5,
                progress: 0
            });
        }
        
        if (Math.random() < 0.25) {
            this.oxygenBubbles.push({
                x: ps2X + (Math.random() - 0.5) * 40,
                y: membraneY - 20,
                speed: 0.5 + Math.random() * 0.5,
                size: 5 + Math.random() * 5,
                alpha: 1
            });
            this.oxygenRate += 0.1;
        }
        
        for (let i = 0; i < 4; i++) {
            this.protons.push({
                x: ps2X + Math.random() * 100,
                y: membraneY + 20,
                targetY: this.simCanvas.height * 0.7,
                speed: 0.8,
                progress: 0
            });
        }
    }
    
    exciteElectronFromPS1() {
        const ps1X = this.simCanvas.width * 0.75;
        const membraneY = this.simCanvas.height * 0.4;
        
        for (let i = 0; i < 2; i++) {
            this.electrons.push({
                x: ps1X,
                y: membraneY,
                stage: 'ps1_to_nadp',
                speed: 1.5,
                progress: 0
            });
        }
    }
    
    updateElectrons() {
        const cytoX = this.simCanvas.width * 0.5;
        const ps1X = this.simCanvas.width * 0.75;
        const membraneY = this.simCanvas.height * 0.4;
        
        for (let i = this.electrons.length - 1; i >= 0; i--) {
            const e = this.electrons[i];
            
            switch (e.stage) {
                case 'ps2_to_cyto':
                    e.progress += 0.02;
                    e.x = this.simCanvas.width * 0.25 + (cytoX - this.simCanvas.width * 0.25) * Math.min(e.progress, 1);
                    e.y = membraneY + Math.sin(e.progress * Math.PI) * 20;
                    
                    if (e.progress >= 1) {
                        e.stage = 'cyto_to_ps1';
                        e.progress = 0;
                        this.electronRate += 0.5;
                    }
                    break;
                    
                case 'cyto_to_ps1':
                    e.progress += 0.02;
                    e.x = cytoX + (ps1X - cytoX) * Math.min(e.progress, 1);
                    e.y = membraneY + Math.sin(e.progress * Math.PI) * 15;
                    
                    if (e.progress >= 1) {
                        e.stage = 'at_ps1';
                        e.progress = 0;
                    }
                    break;
                    
                case 'ps1_to_nadp':
                    e.progress += 0.03;
                    e.y = membraneY - 50 * e.progress;
                    
                    if (e.progress >= 1) {
                        this.electrons.splice(i, 1);
                        this.atpRate += 0.3;
                        
                        if (Math.random() < 0.3) {
                            this.atpMolecules.push({
                                x: this.simCanvas.width * 0.6 + Math.random() * 200,
                                y: membraneY + 50 + Math.random() * 100,
                                alpha: 1,
                                scale: 0
                            });
                        }
                    }
                    break;
            }
        }
    }
    
    updateProtons() {
        for (let i = this.protons.length - 1; i >= 0; i--) {
            const p = this.protons[i];
            p.progress += 0.01;
            p.y = p.y + (p.targetY - p.y) * 0.02;
            
            if (p.progress >= 1) {
                this.protons.splice(i, 1);
            }
        }
    }
    
    updateOxygenBubbles() {
        for (let i = this.oxygenBubbles.length - 1; i >= 0; i--) {
            const bubble = this.oxygenBubbles[i];
            bubble.y -= bubble.speed;
            bubble.alpha -= 0.005;
            bubble.size += 0.05;
            
            if (bubble.alpha <= 0 || bubble.y < 0) {
                this.oxygenBubbles.splice(i, 1);
            }
        }
    }
    
    updateAtpMolecules() {
        for (let i = this.atpMolecules.length - 1; i >= 0; i--) {
            const atp = this.atpMolecules[i];
            atp.scale = Math.min(atp.scale + 0.05, 1);
            atp.alpha -= 0.003;
            
            if (atp.alpha <= 0) {
                this.atpMolecules.splice(i, 1);
            }
        }
    }
    
    updateStats() {
        document.getElementById('oxygenRate').textContent = this.oxygenRate.toFixed(1);
        document.getElementById('atpRate').textContent = this.atpRate.toFixed(1);
        document.getElementById('electronRate').textContent = this.electronRate.toFixed(1);
        document.getElementById('photonCount').textContent = this.photonCount;
        
        this.oxygenRate = Math.max(0, this.oxygenRate - 0.01);
        this.atpRate = Math.max(0, this.atpRate - 0.01);
        this.electronRate = Math.max(0, this.electronRate - 0.02);
    }
    
    updateRateHistory() {
        this.rateHistory.push(this.electronRate);
        if (this.rateHistory.length > 100) {
            this.rateHistory.shift();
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
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '12px Arial';
        ctx.fillText('类囊体膜', this.simCanvas.width / 2 - 30, y + 5);
    }
    
    drawPS2() {
        const ctx = this.simCtx;
        const x = this.simCanvas.width * 0.25;
        const y = this.simCanvas.height * 0.4;
        
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 50);
        gradient.addColorStop(0, this.ps2State === 'excited' ? 'rgba(255, 255, 0, 0.8)' : 'rgba(100, 200, 100, 0.6)');
        gradient.addColorStop(1, 'rgba(50, 100, 50, 0.2)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(x, y, 50, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.ps2State === 'excited' ? '#FFD700' : '#4CAF50';
        ctx.beginPath();
        ctx.ellipse(x, y, 35, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PSII', x, y + 5);
        
        if (this.ps2State === 'excited') {
            this.ps2State = 'rest';
        }
    }
    
    drawCytochrome() {
        const ctx = this.simCtx;
        const x = this.simCanvas.width * 0.5;
        const y = this.simCanvas.height * 0.4;
        
        ctx.fillStyle = '#9C27B0';
        ctx.beginPath();
        ctx.ellipse(x, y, 30, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Cyt', x, y + 4);
        
        ctx.strokeStyle = 'rgba(156, 39, 176, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.simCanvas.width * 0.25 + 50, y);
        ctx.lineTo(x - 30, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 30, y);
        ctx.lineTo(this.simCanvas.width * 0.75 - 50, y);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    
    drawPS1() {
        const ctx = this.simCtx;
        const x = this.simCanvas.width * 0.75;
        const y = this.simCanvas.height * 0.4;
        
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 50);
        gradient.addColorStop(0, this.ps1State === 'excited' ? 'rgba(255, 255, 0, 0.8)' : 'rgba(100, 200, 100, 0.6)');
        gradient.addColorStop(1, 'rgba(50, 100, 50, 0.2)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(x, y, 50, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.ps1State === 'excited' ? '#FFD700' : '#4CAF50';
        ctx.beginPath();
        ctx.ellipse(x, y, 35, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PSI', x, y + 5);
        
        if (this.ps1State === 'excited') {
            this.ps1State = 'rest';
        }
    }
    
    drawATPSynthase() {
        const ctx = this.simCtx;
        const x = this.simCanvas.width * 0.6;
        const y = this.simCanvas.height * 0.4;
        
        ctx.fillStyle = '#2196F3';
        ctx.beginPath();
        ctx.moveTo(x - 20, y - 25);
        ctx.lineTo(x + 20, y - 25);
        ctx.lineTo(x + 15, y + 40);
        ctx.lineTo(x - 15, y + 40);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#64B5F6';
        ctx.beginPath();
        ctx.ellipse(x, y - 35, 25, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('ATP合酶', x, y + 55);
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
            
            ctx.strokeStyle = photon.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(photon.x - 8, photon.y);
            ctx.lineTo(photon.x + 8, photon.y);
            ctx.moveTo(photon.x, photon.y - 8);
            ctx.lineTo(photon.x, photon.y + 8);
            ctx.stroke();
            
            ctx.shadowBlur = 0;
        }
    }
    
    drawElectrons() {
        const ctx = this.simCtx;
        for (const e of this.electrons) {
            ctx.fillStyle = '#00E5FF';
            ctx.shadowColor = '#00E5FF';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(e.x, e.y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('e⁻', e.x, e.y + 3);
        }
    }
    
    drawProtons() {
        const ctx = this.simCtx;
        for (const p of this.protons) {
            ctx.fillStyle = '#FF5722';
            ctx.shadowColor = '#FF5722';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('H⁺', p.x, p.y + 3);
        }
    }
    
    drawOxygenBubbles() {
        const ctx = this.simCtx;
        for (const bubble of this.oxygenBubbles) {
            ctx.fillStyle = `rgba(200, 230, 255, ${bubble.alpha})`;
            ctx.strokeStyle = `rgba(255, 255, 255, ${bubble.alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }
    
    drawATPMolecules() {
        const ctx = this.simCtx;
        for (const atp of this.atpMolecules) {
            ctx.save();
            ctx.translate(atp.x, atp.y);
            ctx.scale(atp.scale, atp.scale);
            ctx.globalAlpha = atp.alpha;
            
            ctx.fillStyle = '#FF9800';
            ctx.beginPath();
            ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('ATP', 0, 4);
            
            ctx.restore();
        }
    }
    
    drawChart() {
        const ctx = this.chartCtx;
        const width = this.chartCanvas.width;
        const height = this.chartCanvas.height;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(0, 0, width, height);
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const y = (height / 5) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        
        if (this.rateHistory.length > 1) {
            const maxRate = Math.max(...this.rateHistory, 10);
            const stepX = width / 100;
            
            ctx.strokeStyle = '#00FF7F';
            ctx.lineWidth = 2;
            ctx.beginPath();
            
            for (let i = 0; i < this.rateHistory.length; i++) {
                const x = i * stepX;
                const y = height - (this.rateHistory[i] / maxRate) * (height - 20);
                
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
            
            const gradient = ctx.createLinearGradient(0, 0, 0, height);
            gradient.addColorStop(0, 'rgba(0, 255, 127, 0.3)');
            gradient.addColorStop(1, 'rgba(0, 255, 127, 0)');
            ctx.fillStyle = gradient;
            ctx.lineTo(width, height);
            ctx.lineTo(0, height);
            ctx.closePath();
            ctx.fill();
        }
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '10px Arial';
        ctx.fillText('电子传递速率', 10, 15);
    }
    
    animate() {
        this.simCtx.clearRect(0, 0, this.simCanvas.width, this.simCanvas.height);
        
        this.drawMembrane();
        this.drawPS2();
        this.drawCytochrome();
        this.drawPS1();
        this.drawATPSynthase();
        
        if (this.isRunning) {
            this.generatePhotons();
            this.updatePhotons();
            this.updateElectrons();
            this.updateProtons();
            this.updateOxygenBubbles();
            this.updateAtpMolecules();
            this.updateStats();
            this.updateRateHistory();
        }
        
        this.drawPhotons();
        this.drawElectrons();
        this.drawProtons();
        this.drawOxygenBubbles();
        this.drawATPMolecules();
        
        this.drawChart();
        
        requestAnimationFrame(() => this.animate());
    }
    
    async saveRecord() {
        const record = {
            lightIntensity: this.lightIntensity,
            wavelength: this.wavelength,
            oxygenRate: this.oxygenRate,
            atpRate: this.atpRate,
            electronRate: this.electronRate,
            photonCount: this.photonCount
        };
        
        try {
            const response = await fetch('/api/records', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(record)
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                this.loadRecords();
                console.log('记录保存成功:', result.data);
            } else {
                console.error('记录保存失败:', result.errors);
                alert('记录保存失败: ' + (result.errors ? result.errors.join(', ') : '未知错误'));
            }
        } catch (err) {
            console.error('Error saving record:', err);
            alert('网络错误，请稍后重试');
        }
    }
    
    async loadRecords() {
        try {
            const response = await fetch('/api/records');
            const records = await response.json();
            this.displayRecords(records);
        } catch (err) {
            console.error('Error loading records:', err);
        }
    }
    
    displayRecords(records) {
        const container = document.getElementById('recordsList');
        container.innerHTML = '';
        
        records.slice().reverse().forEach(record => {
            const div = document.createElement('div');
            div.className = 'record-item';
            div.innerHTML = `
                <div class="time">${new Date(record.timestamp).toLocaleString('zh-CN')}</div>
                <div>光强: ${record.lightIntensity}% | 波长: ${record.wavelength}nm</div>
                <div>O₂: ${record.oxygenRate.toFixed(1)} | ATP: ${record.atpRate.toFixed(1)}</div>
            `;
            container.appendChild(div);
        });
    }
}

window.addEventListener('load', () => {
    new PhotosynthesisSimulation();
});

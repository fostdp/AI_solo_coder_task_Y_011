const ElectronState = {
    IDLE: 'idle',
    AT_PSII: 'at_psii',
    TO_CYTOCHROME: 'to_cytochrome',
    AT_CYTOCHROME: 'at_cytochrome',
    TO_PSI: 'to_psi',
    AT_PSI: 'at_psi',
    TO_NADP: 'to_nadp',
    COMPLETED: 'completed'
};

const ElectronTransition = {
    EXCITE_PSII: 'excite_psii',
    START_TRANSFER: 'start_transfer',
    REACH_CYTOCHROME: 'reach_cytochrome',
    LEAVE_CYTOCHROME: 'leave_cytochrome',
    REACH_PSI: 'reach_psi',
    EXCITE_PSI: 'excite_psi',
    LEAVE_PSI: 'leave_psi',
    FINISH_TRANSFER: 'finish_transfer'
};

class ElectronStateMachine {
    constructor(id, config = {}) {
        this.id = id;
        this.state = ElectronState.IDLE;
        this.previousState = null;
        this.transitionProgress = 0;
        this.speed = config.speed || 0.02;
        this.isActive = false;
        
        this.stateChangeHandlers = [];
        this.transitionHandlers = [];
        
        this.transitionMap = this.buildTransitionMap();
    }

    buildTransitionMap() {
        return {
            [ElectronState.IDLE]: {
                [ElectronTransition.EXCITE_PSII]: ElectronState.AT_PSII
            },
            [ElectronState.AT_PSII]: {
                [ElectronTransition.START_TRANSFER]: ElectronState.TO_CYTOCHROME
            },
            [ElectronState.TO_CYTOCHROME]: {
                [ElectronTransition.REACH_CYTOCHROME]: ElectronState.AT_CYTOCHROME
            },
            [ElectronState.AT_CYTOCHROME]: {
                [ElectronTransition.LEAVE_CYTOCHROME]: ElectronState.TO_PSI
            },
            [ElectronState.TO_PSI]: {
                [ElectronTransition.REACH_PSI]: ElectronState.AT_PSI
            },
            [ElectronState.AT_PSI]: {
                [ElectronTransition.EXCITE_PSI]: ElectronState.TO_NADP
            },
            [ElectronState.TO_NADP]: {
                [ElectronTransition.FINISH_TRANSFER]: ElectronState.COMPLETED
            }
        };
    }

    canTransition(transition) {
        const validTransitions = this.transitionMap[this.state];
        return validTransitions && validTransitions[transition] !== undefined;
    }

    transition(transition) {
        if (!this.canTransition(transition)) {
            console.warn(`Invalid transition ${transition} from state ${this.state}`);
            return false;
        }

        const nextState = this.transitionMap[this.state][transition];
        this.previousState = this.state;
        this.state = nextState;
        this.transitionProgress = 0;
        this.isActive = true;

        this.notifyStateChange();
        return true;
    }

    update(deltaTime = 1) {
        if (!this.isActive || this.state === ElectronState.COMPLETED || this.state === ElectronState.IDLE) {
            return false;
        }

        const progressIncrement = this.speed * deltaTime;
        this.transitionProgress = Math.min(this.transitionProgress + progressIncrement, 1);

        if (this.transitionProgress >= 1) {
            this.autoTransition();
        }

        this.notifyTransitionUpdate();
        return true;
    }

    autoTransition() {
        const autoTransitions = {
            [ElectronState.TO_CYTOCHROME]: ElectronTransition.REACH_CYTOCHROME,
            [ElectronState.AT_CYTOCHROME]: ElectronTransition.LEAVE_CYTOCHROME,
            [ElectronState.TO_PSI]: ElectronTransition.REACH_PSI,
            [ElectronState.TO_NADP]: ElectronTransition.FINISH_TRANSFER
        };

        const transition = autoTransitions[this.state];
        if (transition) {
            this.transition(transition);
        }
    }

    exciteAtPSII() {
        return this.transition(ElectronTransition.EXCITE_PSII);
    }

    startTransferFromPSII() {
        return this.transition(ElectronTransition.START_TRANSFER);
    }

    exciteAtPSI() {
        if (this.state === ElectronState.AT_PSI) {
            return this.transition(ElectronTransition.EXCITE_PSI);
        }
        return false;
    }

    onStateChange(handler) {
        this.stateChangeHandlers.push(handler);
    }

    onTransitionUpdate(handler) {
        this.transitionHandlers.push(handler);
    }

    notifyStateChange() {
        this.stateChangeHandlers.forEach(handler => {
            handler(this.state, this.previousState, this);
        });
    }

    notifyTransitionUpdate() {
        this.transitionHandlers.forEach(handler => {
            handler(this.state, this.transitionProgress, this);
        });
    }

    getState() {
        return this.state;
    }

    getProgress() {
        return this.transitionProgress;
    }

    isCompleted() {
        return this.state === ElectronState.COMPLETED;
    }

    reset() {
        this.state = ElectronState.IDLE;
        this.previousState = null;
        this.transitionProgress = 0;
        this.isActive = false;
        this.notifyStateChange();
    }
}

class ElectronAnimator {
    constructor(canvas, config = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.config = {
            membraneY: config.membraneY || 150,
            psIIX: config.psIIX || 200,
            cytochromeX: config.cytochromeX || 400,
            psIX: config.psIX || 600,
            nadpY: config.nadpY || 80,
            electronRadius: config.electronRadius || 6,
            glowIntensity: config.glowIntensity || 15,
            ...config
        };
        
        this.electronPositions = new Map();
    }

    calculatePosition(state, progress) {
        const { membraneY, psIIX, cytochromeX, psIX, nadpY } = this.config;

        switch (state) {
            case ElectronState.IDLE:
            case ElectronState.AT_PSII:
                return { x: psIIX, y: membraneY };

            case ElectronState.TO_CYTOCHROME:
                return {
                    x: this.lerp(psIIX, cytochromeX, progress),
                    y: membraneY + Math.sin(progress * Math.PI) * 20
                };

            case ElectronState.AT_CYTOCHROME:
                return { x: cytochromeX, y: membraneY };

            case ElectronState.TO_PSI:
                return {
                    x: this.lerp(cytochromeX, psIX, progress),
                    y: membraneY + Math.sin(progress * Math.PI) * 15
                };

            case ElectronState.AT_PSI:
                return { x: psIX, y: membraneY };

            case ElectronState.TO_NADP:
                return {
                    x: psIX,
                    y: this.lerp(membraneY, nadpY, progress)
                };

            case ElectronState.COMPLETED:
                return { x: psIX, y: nadpY, opacity: 0 };

            default:
                return { x: psIIX, y: membraneY };
        }
    }

    lerp(start, end, t) {
        return start + (end - start) * t;
    }

    drawElectron(stateMachine) {
        const position = this.calculatePosition(
            stateMachine.getState(),
            stateMachine.getProgress()
        );

        if (position.opacity === 0) return;

        const { electronRadius, glowIntensity } = this.config;
        const ctx = this.ctx;

        ctx.save();
        
        const gradient = ctx.createRadialGradient(
            position.x, position.y, 0,
            position.x, position.y, glowIntensity
        );
        gradient.addColorStop(0, 'rgba(0, 229, 255, 0.8)');
        gradient.addColorStop(0.5, 'rgba(0, 229, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(0, 229, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(position.x, position.y, glowIntensity, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#00E5FF';
        ctx.beginPath();
        ctx.arc(position.x, position.y, electronRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('e⁻', position.x, position.y);

        ctx.restore();

        this.electronPositions.set(stateMachine.id, position);
    }

    drawElectronTrail(stateMachine, trailLength = 5) {
        const { electronRadius } = this.config;
        const ctx = this.ctx;
        const state = stateMachine.getState();
        const progress = stateMachine.getProgress();

        for (let i = 1; i <= trailLength; i++) {
            const trailProgress = Math.max(0, progress - i * 0.05);
            const trailPosition = this.calculatePosition(state, trailProgress);
            const alpha = (1 - i / trailLength) * 0.3;

            ctx.fillStyle = `rgba(0, 229, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(trailPosition.x, trailPosition.y, electronRadius * (1 - i / trailLength * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawAllElectrons(stateMachines, drawTrails = true) {
        if (drawTrails) {
            stateMachines.forEach(sm => {
                if (!sm.isCompleted() && sm.isActive) {
                    this.drawElectronTrail(sm);
                }
            });
        }

        stateMachines.forEach(sm => {
            if (!sm.isCompleted()) {
                this.drawElectron(sm);
            }
        });
    }

    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
}

class ElectronTransferChain {
    constructor(canvas, config = {}) {
        this.animator = new ElectronAnimator(canvas, config);
        this.stateMachines = [];
        this.maxElectrons = config.maxElectrons || 20;
        this.electronIdCounter = 0;
        
        this.onElectronCompleteHandlers = [];
        this.onElectronCreatedHandlers = [];
    }

    createElectron(config = {}) {
        if (this.stateMachines.length >= this.maxElectrons) {
            const completedElectron = this.stateMachines.find(sm => sm.isCompleted());
            if (completedElectron) {
                completedElectron.reset();
                return completedElectron;
            }
            return null;
        }

        const electron = new ElectronStateMachine(++this.electronIdCounter, config);
        
        electron.onStateChange((newState, oldState, sm) => {
            if (newState === ElectronState.COMPLETED) {
                this.notifyElectronComplete(sm);
            }
        });

        this.stateMachines.push(electron);
        this.notifyElectronCreated(electron);
        
        return electron;
    }

    exciteElectronAtPSII() {
        let electron = this.stateMachines.find(sm => sm.getState() === ElectronState.IDLE);
        
        if (!electron) {
            electron = this.createElectron();
        }

        if (electron) {
            electron.exciteAtPSII();
            setTimeout(() => electron.startTransferFromPSII(), 100);
        }

        return electron;
    }

    exciteElectronAtPSI() {
        const electron = this.stateMachines.find(sm => sm.getState() === ElectronState.AT_PSI);
        
        if (electron) {
            electron.exciteAtPSI();
        }

        return electron;
    }

    update(deltaTime = 1) {
        this.stateMachines.forEach(sm => {
            sm.update(deltaTime);
        });

        this.cleanupCompletedElectrons();
    }

    cleanupCompletedElectrons() {
        const completedCount = this.stateMachines.filter(sm => sm.isCompleted()).length;
        if (completedCount > 5) {
            this.stateMachines = this.stateMachines.filter(sm => !sm.isCompleted());
        }
    }

    draw(drawTrails = true) {
        this.animator.drawAllElectrons(this.stateMachines, drawTrails);
    }

    getActiveElectronCount() {
        return this.stateMachines.filter(sm => sm.isActive && !sm.isCompleted()).length;
    }

    getElectronStats() {
        const stats = {
            total: this.stateMachines.length,
            active: 0,
            completed: 0,
            idle: 0,
            byState: {}
        };

        Object.values(ElectronState).forEach(state => {
            stats.byState[state] = 0;
        });

        this.stateMachines.forEach(sm => {
            stats.byState[sm.getState()]++;
            
            if (sm.isCompleted()) stats.completed++;
            else if (sm.getState() === ElectronState.IDLE) stats.idle++;
            else if (sm.isActive) stats.active++;
        });

        return stats;
    }

    onElectronComplete(handler) {
        this.onElectronCompleteHandlers.push(handler);
    }

    onElectronCreated(handler) {
        this.onElectronCreatedHandlers.push(handler);
    }

    notifyElectronComplete(electron) {
        this.onElectronCompleteHandlers.forEach(handler => handler(electron));
    }

    notifyElectronCreated(electron) {
        this.onElectronCreatedHandlers.forEach(handler => handler(electron));
    }

    reset() {
        this.stateMachines.forEach(sm => sm.reset());
        this.stateMachines = [];
        this.electronIdCounter = 0;
    }

    updateAnimatorConfig(config) {
        this.animator.updateConfig(config);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ElectronState,
        ElectronTransition,
        ElectronStateMachine,
        ElectronAnimator,
        ElectronTransferChain
    };
}

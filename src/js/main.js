import '../css/variables.css';
import '../css/base.css';
import '../css/layout.css';
import '../css/components.css';
import '../css/sidebar.css';

import { PhotosynthesisSimulation } from './simulation.js';

let simulation = null;

export function initApp() {
  if (!simulation) {
    simulation = new PhotosynthesisSimulation();
    console.log('🌱 Photosynthesis Simulation initialized');
  }
  return simulation;
}

export function getSimulation() {
  return simulation;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

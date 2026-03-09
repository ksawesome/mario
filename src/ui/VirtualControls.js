/**
 * Virtual touch controls for mobile — DOM overlay.
 * Renders left/right arrows + jump button on screen.
 * Auto-hides on desktop.
 */
export default class VirtualControls {
  constructor(scene) {
    this.scene = scene;
    this.left = false;
    this.right = false;
    this.jumpPressed = false;
    this.jumpDown = false;
    this.enabled = false;

    // Detect touch device
    if (this.isTouchDevice()) {
      this.createControls();
      this.enabled = true;
    }
  }

  isTouchDevice() {
    return ('ontouchstart' in window) ||
      (navigator.maxTouchPoints > 0) ||
      (navigator.msMaxTouchPoints > 0);
  }

  createControls() {
    // Container
    this.container = document.createElement('div');
    this.container.id = 'virtual-controls';
    this.container.style.cssText = `
      position: fixed; bottom: 0; left: 0; right: 0;
      height: 160px; z-index: 1000;
      pointer-events: none; user-select: none;
      -webkit-user-select: none; -webkit-touch-callout: none;
      padding-bottom: env(safe-area-inset-bottom, 0px);
    `;
    document.body.appendChild(this.container);

    // Left button
    this.btnLeft = this.createButton('◀', 'left');
    this.btnLeft.style.cssText += `
      position: absolute; left: 12px; bottom: 25px;
      width: 76px; height: 76px;
    `;

    // Right button
    this.btnRight = this.createButton('▶', 'right');
    this.btnRight.style.cssText += `
      position: absolute; left: 102px; bottom: 25px;
      width: 76px; height: 76px;
    `;

    // Jump button
    this.btnJump = this.createButton('▲', 'jump');
    this.btnJump.style.cssText += `
      position: absolute; right: 12px; bottom: 25px;
      width: 92px; height: 92px; font-size: 30px;
      border-radius: 50%;
    `;

    this.container.appendChild(this.btnLeft);
    this.container.appendChild(this.btnRight);
    this.container.appendChild(this.btnJump);

    this.bindEvents();
  }

  createButton(label) {
    const btn = document.createElement('div');
    btn.textContent = label;
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.25);
      border: 2px solid rgba(255, 255, 255, 0.5);
      border-radius: 12px;
      color: white;
      font-size: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: auto;
      touch-action: none;
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      transition: background 0.1s;
    `;
    return btn;
  }

  bindEvents() {
    const addTouchListeners = (element, onStart, onEnd) => {
      element.addEventListener('touchstart', (e) => {
        e.preventDefault();
        element.style.background = 'rgba(255, 255, 255, 0.5)';
        onStart();
      }, { passive: false });
      element.addEventListener('touchend', (e) => {
        e.preventDefault();
        element.style.background = 'rgba(255, 255, 255, 0.25)';
        onEnd();
      }, { passive: false });
      element.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        element.style.background = 'rgba(255, 255, 255, 0.25)';
        onEnd();
      }, { passive: false });
    };

    addTouchListeners(
      this.btnLeft,
      () => { this.left = true; },
      () => { this.left = false; }
    );

    addTouchListeners(
      this.btnRight,
      () => { this.right = true; },
      () => { this.right = false; }
    );

    addTouchListeners(
      this.btnJump,
      () => { this.jumpPressed = true; this.jumpDown = true; },
      () => { this.jumpDown = false; }
    );
  }

  destroy() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }

  hide() {
    if (this.container) this.container.style.display = 'none';
  }

  show() {
    if (this.container) this.container.style.display = 'block';
  }
}

/* G12288 ISOTOPE POLARISCOPE — HiDPI Canvas Manager */
(function (root) {
  "use strict";

  class CanvasManager {
    constructor(canvas, container, frame, config, onResize) {
      this.canvas = canvas;
      this.container = container;
      this.frame = frame;
      this.config = config;
      this.onResize = onResize || function () {};

      this.ctx = this.canvas.getContext("2d", { alpha: false });
      if (!this.ctx) {
        throw new Error("2D Canvas rendering context could not be initialized.");
      }

      this.metrics = {
        cssWidth: config.WORLD_WIDTH,
        cssHeight: config.WORLD_HEIGHT,
        dpr: 1,
        scale: 1
      };

      this._handleResize = this.resize.bind(this);
      window.addEventListener("resize", this._handleResize, { passive: true });
      this.resize();
    }

    resize() {
      const containerRect = this.container.getBoundingClientRect();
      const styles = window.getComputedStyle(this.container);
      const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);

      const availW = Math.max(320, containerRect.width - padX - 2);
      const availH = Math.max(180, containerRect.height - padY - 2);

      const targetAspect = this.config.ASPECT_RATIO;
      let cssWidth = availW;
      let cssHeight = cssWidth / targetAspect;

      if (cssHeight > availH) {
        cssHeight = availH;
        cssWidth = cssHeight * targetAspect;
      }

      cssWidth = Math.floor(cssWidth);
      cssHeight = Math.floor(cssHeight);

      const dpr = Math.min(window.devicePixelRatio || 1, this.config.MAX_DPR);
      const backingWidth = Math.max(1, Math.round(cssWidth * dpr));
      const backingHeight = Math.max(1, Math.round(cssHeight * dpr));

      this.frame.style.width = cssWidth + "px";
      this.frame.style.height = cssHeight + "px";

      this.canvas.style.width = cssWidth + "px";
      this.canvas.style.height = cssHeight + "px";

      if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
        this.canvas.width = backingWidth;
        this.canvas.height = backingHeight;
      }

      const scaleX = backingWidth / this.config.WORLD_WIDTH;
      const scaleY = backingHeight / this.config.WORLD_HEIGHT;
      this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      this.ctx.imageSmoothingEnabled = true;

      this.metrics = {
        cssWidth,
        cssHeight,
        dpr,
        scale: cssWidth / this.config.WORLD_WIDTH
      };

      this.onResize(this.metrics);
    }

    clientToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * this.config.WORLD_WIDTH;
      const y = ((clientY - rect.top) / rect.height) * this.config.WORLD_HEIGHT;
      return {
        x: Math.max(0, Math.min(this.config.WORLD_WIDTH, x)),
        y: Math.max(0, Math.min(this.config.WORLD_HEIGHT, y))
      };
    }

    clear() {
      this.ctx.fillStyle = this.config.PALETTE.labBgOuter;
      this.ctx.fillRect(0, 0, this.config.WORLD_WIDTH, this.config.WORLD_HEIGHT);
    }

    destroy() {
      window.removeEventListener("resize", this._handleResize);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.CanvasManager = CanvasManager;
})(window);

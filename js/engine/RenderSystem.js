/* G12288 ISOTOPE POLARISCOPE — Layered Rendering System */
(function (root) {
  "use strict";

  class RenderSystem {
    constructor(config) {
      this.config = config;
      this._layers = [];
    }

    registerLayer(name, order, renderFn, options) {
      const opts = options || {};
      const entry = {
        name: name,
        order: order,
        renderFn: renderFn,
        visible: opts.visible !== false,
        worldSpace: opts.worldSpace !== false
      };

      const existing = this._layers.findIndex(function (l) {
        return l.name === name;
      });
      if (existing >= 0) {
        this._layers[existing] = entry;
      } else {
        this._layers.push(entry);
      }

      this._layers.sort(function (a, b) {
        return a.order - b.order;
      });
    }

    setLayerVisible(name, visible) {
      for (let i = 0; i < this._layers.length; i += 1) {
        if (this._layers[i].name === name) {
          this._layers[i].visible = Boolean(visible);
          break;
        }
      }
    }

    render(ctx, state, alpha) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const cam = state.camera;
      const hasCamTransform = cam.offsetX !== 0 || cam.offsetY !== 0 || cam.zoom !== 1;

      state.engine.alpha = alpha;

      for (let i = 0; i < this._layers.length; i += 1) {
        const layer = this._layers[i];
        if (!layer.visible) {
          continue;
        }

        ctx.save();
        if (layer.worldSpace && hasCamTransform) {
          ctx.translate(w * 0.5 + cam.offsetX, h * 0.5 + cam.offsetY);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-w * 0.5, -h * 0.5);
        }
        layer.renderFn(ctx, state, alpha);
        ctx.restore();
      }
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.RenderSystem = RenderSystem;
})(window);

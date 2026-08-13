/* eslint-disable @typescript-eslint/no-require-imports */
const JSDOMEnvironment = require("jest-environment-jsdom").TestEnvironment;
const { TextDecoder, TextEncoder } = require("node:util");

const webGlobals = {
  fetch: globalThis.fetch,
  Headers: globalThis.Headers,
  Request: globalThis.Request,
  Response: globalThis.Response,
  TextDecoder,
  TextEncoder,
};

class MapperJSDOMEnvironment extends JSDOMEnvironment {
  async setup() {
    await super.setup();
    Object.assign(this.global, webGlobals);
    if (!this.global.PointerEvent) {
      const MouseEvent = this.global.MouseEvent;
      this.global.PointerEvent = class PointerEvent extends MouseEvent {
        constructor(type, init = {}) {
          super(type, init);
          this.pointerId = init.pointerId ?? 0;
          this.pointerType = init.pointerType ?? "mouse";
          this.isPrimary = init.isPrimary ?? false;
          this.width = init.width ?? 1;
          this.height = init.height ?? 1;
          this.pressure = init.pressure ?? 0;
        }
      };
    }
  }
}

module.exports = MapperJSDOMEnvironment;

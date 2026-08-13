import { afterEach } from "@jest/globals";

const originalGlobals = new Map<string, PropertyDescriptor | undefined>();
const originalEnvironment = new Map<string, string | undefined>();

function mockDeferred<T extends CallableFunction>(getMock: () => T): T {
  return new Proxy(function deferredMock() {} as unknown as T, {
    apply(_target, thisArgument, argumentsList) {
      return Reflect.apply(getMock(), thisArgument, argumentsList);
    },
    construct(_target, argumentsList) {
      const Mock = getMock();
      return Reflect.construct(Mock, argumentsList, Mock);
    },
  }) as T;
}

function stubGlobal(name: string, value: unknown) {
  if (!originalGlobals.has(name)) {
    originalGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }

  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  });
}

function restoreGlobals() {
  originalGlobals.forEach((descriptor, name) => {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
      return;
    }

    delete (globalThis as Record<string, unknown>)[name];
  });
  originalGlobals.clear();
}

function stubEnv(name: string, value: string) {
  if (!originalEnvironment.has(name)) {
    originalEnvironment.set(name, process.env[name]);
  }
  process.env[name] = value;
}

function restoreEnv() {
  originalEnvironment.forEach((value, name) => {
    if (value === undefined) {
      delete process.env[name];
      return;
    }

    process.env[name] = value;
  });
  originalEnvironment.clear();
}

Object.assign(globalThis, {
  mockDeferred,
  restoreEnv,
  restoreGlobals,
  stubEnv,
  stubGlobal,
});

afterEach(() => {
  restoreGlobals();
  restoreEnv();
});

declare global {
  var mockDeferred: <T extends CallableFunction>(getMock: () => T) => T;
  var stubGlobal: (name: string, value: unknown) => void;
  var restoreGlobals: () => void;
  var stubEnv: (name: string, value: string) => void;
  var restoreEnv: () => void;
}

export {};

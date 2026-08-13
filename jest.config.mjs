import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const fullCoverage = {
  branches: 100,
  functions: 100,
  lines: 100,
  statements: 100,
};

const config = {
  clearMocks: true,
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/tests/jest.setup.ts"],
  modulePathIgnorePatterns: ["<rootDir>/.next/"],
  moduleNameMapper: {
    "^@mapper/map-renderer$": "<rootDir>/src/map-renderer/index.ts",
    "^@mapper/road-routing$": "<rootDir>/road-routing/src/index.ts",
    "^@mapper/map-theme-sdk$": "<rootDir>/sdk/src/index.ts",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "road-routing/src/**/*.ts",
    "!road-routing/src/contracts.ts",
    "!src/generated/**",
    "!**/*.spec.{ts,tsx}",
    "!**/*.d.ts",
  ],
  coverageProvider: "v8",
  coverageDirectory: "coverage",
  coverageReporters: ["text", "html", "json-summary"],
  coverageThreshold: {
    global: fullCoverage,
    "./src/**/*.{ts,tsx}": fullCoverage,
    "./road-routing/src/**/*.ts": fullCoverage,
  },
};

export default createJestConfig(config);

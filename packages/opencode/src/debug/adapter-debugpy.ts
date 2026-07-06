import { type DebugAdapter } from "./debug"

export const Debugpy: DebugAdapter = {
  name: "debugpy",
  language: "python",
  launchCommand: "python",
  launchArgs: ["-m", "debugpy", "--listen", "0.0.0.0:5678", "--wait-for-client"],
  initialArgs: {
    clientID: "opencode",
    adapterID: "debugpy",
    pathFormat: "path",
    linesStartAt1: true,
    columnsStartAt1: true,
    supportsRunInTerminalRequest: false,
    supportsVariablePaging: false,
    supportsVariableType: true,
    supportsMemoryReferences: false,
    supportsProgressReporting: false,
  },
  launchArgsForProgram(program: string, _args: string[], cwd: string) {
    return {
      noDebug: false,
      program,
      cwd,
      console: "integratedTerminal",
      justMyCode: true,
    }
  },
}

export * as AdapterDebugpy from "./adapter-debugpy"
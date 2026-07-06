import { type DebugAdapter } from "./debug"

export const Dlv: DebugAdapter = {
  name: "dlv",
  language: "go",
  launchCommand: "dlv",
  launchArgs: ["dap"],
  initialArgs: {
    clientID: "opencode",
    adapterID: "dlv",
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
      outputMode: "debug",
      showGlobalVariables: false,
    }
  },
}

export * as AdapterDlv from "./adapter-dlv"
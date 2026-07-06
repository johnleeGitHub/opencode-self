import { type DebugAdapter } from "./debug"

export const Lldb: DebugAdapter = {
  name: "lldb-dap",
  language: "c",
  launchCommand: "lldb-dap",
  launchArgs: [],
  initialArgs: {
    clientID: "opencode",
    adapterID: "lldb-dap",
    pathFormat: "path",
    linesStartAt1: true,
    columnsStartAt1: true,
    supportsRunInTerminalRequest: false,
    supportsVariablePaging: false,
    supportsVariableType: true,
    supportsMemoryReferences: false,
    supportsProgressReporting: false,
  },
  launchArgsForProgram(program: string, args: string[], cwd: string) {
    return {
      noDebug: false,
      program,
      args,
      cwd,
      stopOnEntry: false,
      initCommands: [],
      preRunCommands: [],
      stopCommands: [],
      exitCommands: [],
    }
  },
}

export * as AdapterLldb from "./adapter-lldb"
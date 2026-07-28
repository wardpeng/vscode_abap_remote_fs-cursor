import * as https from "https"
import * as http from "http"
import { EventEmitter } from "events"
import * as vscode from "vscode"

let keepAliveGuardInstalled = false

function isCursorHost(): boolean {
  return !!vscode.env?.appName?.toLowerCase().includes("cursor")
}

export function createHostCompatibleHttpsAgent(options: https.AgentOptions): https.Agent {
  if (!isCursorHost()) return new https.Agent(options)

  return new https.Agent({
    ...options,
    keepAlive: false
  })
}

export function installCursorSocketKeepAliveGuard(): void {
  if (keepAliveGuardInstalled || !isCursorHost()) return

  const eventEmitterPrototype = EventEmitter.prototype as EventEmitter & {
    emit: (event: string | symbol, ...args: any[]) => boolean
    __abapfsCursorKeepAliveGuard?: boolean
  }
  const originalEventEmitterEmit = eventEmitterPrototype.emit
  eventEmitterPrototype.emit = function (event: string | symbol, ...args: any[]): boolean {
    if (event === "socket") ensureSocketSetKeepAlive(args[0])
    return originalEventEmitterEmit.call(this, event, ...args)
  }

  const requestPrototype = http.ClientRequest?.prototype as
    | (http.ClientRequest & {
        emit: (event: string | symbol, ...args: any[]) => boolean
        __abapfsCursorKeepAliveGuard?: boolean
      })
    | undefined
  if (!requestPrototype || requestPrototype.__abapfsCursorKeepAliveGuard) return

  const originalEmit = requestPrototype.emit
  requestPrototype.emit = function (event: string | symbol, ...args: any[]): boolean {
    if (event === "socket") ensureSocketSetKeepAlive(args[0])
    return originalEmit.call(this, event, ...args)
  }

  Object.defineProperty(requestPrototype, "__abapfsCursorKeepAliveGuard", {
    value: true,
    configurable: false
  })
  Object.defineProperty(eventEmitterPrototype, "__abapfsCursorKeepAliveGuard", {
    value: true,
    configurable: false
  })
  keepAliveGuardInstalled = true
}

function ensureSocketSetKeepAlive(socket: unknown): void {
  const candidate = socket as
    | {
        setKeepAlive?: unknown
        setTimeout?: unknown
      }
    | undefined
  if (!candidate) return

  ensureSocketFunction(candidate, "setKeepAlive")
  ensureSocketFunction(candidate, "setTimeout")
}

function ensureSocketFunction(
  socket: { setKeepAlive?: unknown; setTimeout?: unknown },
  name: "setKeepAlive" | "setTimeout"
): void {
  if (typeof socket[name] === "function") return

  Object.defineProperty(socket, name, {
    value: () => socket,
    configurable: true
  })
}

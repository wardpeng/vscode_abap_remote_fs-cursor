import * as vscode from "vscode"

export interface HostInfo {
  appName: string
  isCursor: boolean
  hasLanguageModelApi: boolean
  hasLanguageModelTools: boolean
  hasChatModels: boolean
}

function getLanguageModelApi(): typeof vscode.lm | undefined {
  return (vscode as typeof vscode & { lm?: typeof vscode.lm }).lm
}

export function getHostInfo(): HostInfo {
  const appName = vscode.env.appName || ""
  const lm = getLanguageModelApi()

  return {
    appName,
    isCursor: appName.toLowerCase().includes("cursor"),
    hasLanguageModelApi: !!lm,
    hasLanguageModelTools: typeof lm?.registerTool === "function" && !!lm?.tools,
    hasChatModels: typeof lm?.selectChatModels === "function"
  }
}

export function getLanguageModelTools(): readonly vscode.LanguageModelToolInformation[] {
  const lm = getLanguageModelApi()
  if (!lm?.tools) return []
  return Array.from(lm.tools)
}

export async function selectChatModelsSafely(): Promise<vscode.LanguageModelChat[]> {
  const lm = getLanguageModelApi()
  if (typeof lm?.selectChatModels !== "function") return []
  return lm.selectChatModels({})
}

export function onDidChangeChatModelsSafely(listener: () => void): vscode.Disposable | undefined {
  const lm = getLanguageModelApi()
  if (typeof lm?.onDidChangeChatModels !== "function") return undefined
  return lm.onDidChangeChatModels(listener)
}

export function registerLanguageModelToolSafely(
  name: string,
  tool: vscode.LanguageModelTool<any>
): vscode.Disposable | undefined {
  const lm = getLanguageModelApi()
  if (typeof lm?.registerTool !== "function") return undefined
  return lm.registerTool(name, tool)
}

export async function invokeLanguageModelToolSafely(
  name: string,
  options: vscode.LanguageModelToolInvocationOptions<any>,
  token: vscode.CancellationToken
): Promise<vscode.LanguageModelToolResult | undefined> {
  const lm = getLanguageModelApi()
  if (typeof lm?.invokeTool !== "function") return undefined
  return lm.invokeTool(name, options, token)
}

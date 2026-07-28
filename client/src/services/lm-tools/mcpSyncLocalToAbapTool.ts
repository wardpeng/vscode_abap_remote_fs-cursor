import * as vscode from "vscode"

function resolveSourceUri(sourcePath: string): vscode.Uri {
  if (!sourcePath?.trim()) {
    throw new Error("sourcePath is required")
  }

  return sourcePath.startsWith("file://")
    ? vscode.Uri.parse(sourcePath)
    : vscode.Uri.file(sourcePath)
}

function validateTargetUri(targetFileUri: string): vscode.Uri {
  if (!targetFileUri?.trim()) {
    throw new Error("targetFileUri is required")
  }

  const uri = vscode.Uri.parse(targetFileUri)
  if (uri.scheme !== "adt") {
    throw new Error(
      `Invalid target URI scheme '${uri.scheme}'. Expected 'adt://' URI. ` +
        "Use get_abap_object_workspace_uri to get the correct targetFileUri."
    )
  }

  return uri
}

export async function executeSyncLocalToAbap(
  sourcePath: string,
  targetFileUri: string
): Promise<{ bytes: number; lineCount: number }> {
  const sourceUri = resolveSourceUri(sourcePath)
  const targetUri = validateTargetUri(targetFileUri)

  const content = await vscode.workspace.fs.readFile(sourceUri)
  await vscode.workspace.fs.writeFile(targetUri, Buffer.from(content))

  const text = Buffer.from(content).toString("utf8")
  return {
    bytes: content.byteLength,
    lineCount: text.length === 0 ? 0 : text.split(/\r?\n/).length
  }
}

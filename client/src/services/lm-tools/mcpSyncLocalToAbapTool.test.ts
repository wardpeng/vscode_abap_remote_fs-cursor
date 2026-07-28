jest.mock(
  "vscode",
  () => ({
    workspace: {
      fs: {
        readFile: jest.fn(),
        writeFile: jest.fn().mockResolvedValue(undefined)
      }
    },
    Uri: {
      parse: jest.fn((value: string) => {
        const scheme = value.split(":")[0]
        return { scheme, toString: () => value }
      }),
      file: jest.fn((value: string) => ({ scheme: "file", fsPath: value, toString: () => value }))
    }
  }),
  { virtual: true }
)

import * as vscode from "vscode"
import { executeSyncLocalToAbap } from "./mcpSyncLocalToAbapTool"

describe("mcpSyncLocalToAbapTool", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("syncs a local draft path into an adt target", async () => {
    const bytes = Buffer.from("REPORT ztest.\nWRITE 'ok'.", "utf8")
    ;(vscode.workspace.fs.readFile as jest.Mock).mockResolvedValue(bytes)

    const result = await executeSyncLocalToAbap(
      "C:/tmp/ZTEST_with_comments.prog.abap",
      "adt://s4d/System Library/ZTEST.prog.abap"
    )

    expect(vscode.Uri.file).toHaveBeenCalledWith("C:/tmp/ZTEST_with_comments.prog.abap")
    expect(vscode.workspace.fs.readFile).toHaveBeenCalled()
    expect(vscode.workspace.fs.writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ scheme: "adt" }),
      expect.any(Buffer)
    )
    expect(result).toEqual({ bytes: bytes.byteLength, lineCount: 2 })
  })

  it("accepts file:// source paths", async () => {
    ;(vscode.workspace.fs.readFile as jest.Mock).mockResolvedValue(Buffer.from("", "utf8"))

    await executeSyncLocalToAbap("file:///tmp/z.abap", "adt://s4d/path")

    expect(vscode.Uri.parse).toHaveBeenCalledWith("file:///tmp/z.abap")
  })

  it("rejects non-adt targets", async () => {
    await expect(
      executeSyncLocalToAbap("C:/tmp/z.abap", "file:///tmp/target.abap")
    ).rejects.toThrow("Expected 'adt://' URI")
  })

  it("rejects empty source path", async () => {
    await expect(executeSyncLocalToAbap("", "adt://s4d/path")).rejects.toThrow(
      "sourcePath is required"
    )
  })
})

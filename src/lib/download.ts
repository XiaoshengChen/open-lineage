export function downloadText(filename: string, contents: string, mime = 'text/plain'): void {
  const blob = new Blob([contents], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function readFile(file: File): Promise<string> {
  return file.text()
}

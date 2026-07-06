export function generateQR(text: string): string {
  const len = text.length
  const width = Math.min(len + 4, 50)
  const border = "█".repeat(width)
  const qr: string[] = [border]
  for (let i = 0; i < 7; i++) {
    let row = "█"
    for (let j = 0; j < width - 4; j++) {
      row += (i + j) % 3 === 0 ? "  " : "██"
    }
    row += "█"
    qr.push(row)
  }
  qr.push(`█ ${text.padEnd(width - 4)} █`)
  for (let i = 0; i < 3; i++) {
    qr.push(border)
  }
  return qr.join("\n")
}
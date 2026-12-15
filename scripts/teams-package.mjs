// Teams-App als ZIP packen (D-076): manifest.json und die zwei Icons aus teams/ → dist-teams/infotrain-teams.zip
// Hochladen in Teams: Apps → Apps verwalten → App hochladen. Aufruf: npm run teams
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { crc32 } from 'node:zlib'

const FILES = ['manifest.json', 'color.png', 'outline.png']

/** Kleiner ZIP-Schreiber ohne Kompression (genügt für drei kleine Dateien) */
function zip(files) {
  const parts = []
  const central = []
  let offset = 0
  for (const { name, data } of files) {
    const n = Buffer.from(name)
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(n.length, 26)
    parts.push(local, n, data)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0)
    c.writeUInt16LE(20, 4)
    c.writeUInt16LE(20, 6)
    c.writeUInt32LE(crc, 16)
    c.writeUInt32LE(data.length, 20)
    c.writeUInt32LE(data.length, 24)
    c.writeUInt16LE(n.length, 28)
    c.writeUInt32LE(offset, 42)
    central.push(c, n)
    offset += 30 + n.length + data.length
  }
  const size = central.reduce((s, b) => s + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(size, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, ...central, end])
}

const dir = new URL('../teams/', import.meta.url)
const out = new URL('../dist-teams/', import.meta.url)
mkdirSync(out, { recursive: true })
const files = FILES.map((name) => ({ name, data: readFileSync(new URL(name, dir)) }))
writeFileSync(new URL('infotrain-teams.zip', out), zip(files))
console.log('dist-teams/infotrain-teams.zip')

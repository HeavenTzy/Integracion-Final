import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export async function readJsonArray(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    if (error.code === 'ENOENT') {
      return []
    }

    throw error
  }
}

export async function writeJsonArrayAtomic(filePath, rows) {
  await mkdir(dirname(filePath), { recursive: true })

  const tempFile = `${filePath}.${process.pid}.${Date.now()}.tmp`
  const payload = `${JSON.stringify(rows, null, 2)}\n`

  await writeFile(tempFile, payload, 'utf8')
  await rename(tempFile, filePath)
}

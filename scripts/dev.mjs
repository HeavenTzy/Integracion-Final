import { spawn } from 'node:child_process'
import { join } from 'node:path'

const nodeCommand = process.execPath
const viteBin = join('node_modules', 'vite', 'bin', 'vite.js')

const processes = [
  startProcess('inventory', ['backend/inventory-service/server.mjs']),
  startProcess('enrichment', ['backend/enrichment-service/server.mjs']),
  startProcess('external-api', ['backend/external-api-service/server.mjs']),
  startProcess('front', [viteBin]),
]

function shutdown(signal) {
  for (const child of processes) {
    child.kill(signal)
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    shutdown(signal)
    process.exit(0)
  })
}

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM')
      process.exit(code)
    }
  })
}

function startProcess(label, args) {
  const child = spawn(nodeCommand, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${label}] ${chunk}`)
  })

  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${label}] ${chunk}`)
  })

  return child
}

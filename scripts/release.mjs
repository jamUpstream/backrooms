import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { relative, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' })
const site = 'https://backrooms-aj7.pages.dev/'
const commit = git('rev-parse', 'HEAD')
function checkTree() {
  if (
    git('branch', '--show-current') !== 'main' ||
    git('rev-parse', 'HEAD') !== commit ||
    git('status', '--porcelain')
  ) {
    throw Error('Release requires a clean main branch at the same commit throughout the build.')
  }
}

checkTree()
npm('run', 'build')
checkTree()
execFileSync('git', ['push', 'origin', 'main'], { stdio: 'inherit' })
checkTree()
if (git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== commit) {
  throw Error('GitHub main differs from this build. Skipping deployment.')
}
npm(
  'exec',
  '--',
  'wrangler',
  'pages',
  'deploy',
  'dist',
  '--project-name',
  'backrooms',
  '--branch',
  'main',
  '--commit-hash',
  commit,
)

const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((entry) =>
  entry.isFile(),
)
for (const entry of files) {
  const path = join(entry.parentPath, entry.name)
  const file = relative('dist', path).replaceAll('\\', '/')
  const url = new URL(file === 'index.html' ? '' : file, site)
  const local = readFileSync(path)
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
      if (!response.ok || !local.equals(Buffer.from(await response.arrayBuffer()))) {
        throw Error('Production differs from build at ' + url)
      }
      break
    } catch (error) {
      if (attempt >= 8) throw error
      await wait(3000)
    }
  }
}
console.log('Verified', commit, 'on GitHub and', files.length, 'files at', site)

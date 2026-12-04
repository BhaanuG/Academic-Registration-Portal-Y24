// Rewrites the counts in README.md:  npm run count
// Counts every file git tracks (stage new files first), except README.md itself, which the counts are part of.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const [START, END] = ['<!-- counts:start -->', '<!-- counts:end -->']
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter((f) => f && f !== 'README.md')

const counted = files.map((file) => {
  const bytes = readFileSync(file)
  if (bytes.includes(0)) return { file, binary: true, bytes: bytes.length }
  const text = bytes.toString('utf8')
  return {
    file,
    lines: text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0,
    words: text.split(/\s+/).filter(Boolean).length,
    characters: [...text].length,
  }
})
const text = counted.filter((f) => !f.binary)
const binary = counted.filter((f) => f.binary)

const n = (value) => value.toLocaleString('en-US')
const sum = (list) => ['lines', 'words', 'characters'].map((key) => n(list.reduce((total, f) => total + f[key], 0)))
const table = (heading, groups) =>
  [
    `| ${heading} | Files | Lines | Words | Characters |`,
    '| --- | ---: | ---: | ---: | ---: |',
    ...groups.map(([name, list]) => `| ${name} | ${[n(list.length), ...sum(list)].join(' | ')} |`),
  ].join('\n')
const group = (list, key) => list.reduce((all, f) => ((all[key(f)] ||= []).push(f), all), {})
const groupBy = (list, key) => Object.entries(group(list, key)).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))

const areas = [
  ['Pages and components (`src/portal`)', (f) => f.startsWith('src/portal/')],
  ['Styles (`src/app/**/*.css`)', (f) => f.startsWith('src/app/') && f.endsWith('.css')],
  ['API and page shell (`src/app`)', (f) => f.startsWith('src/app/')],
  ['Server library (`src/lib`)', (f) => f.startsWith('src/lib/')],
  ['Tests (`tests`)', (f) => f.startsWith('tests/')],
  ['Scripts (`scripts`)', (f) => f.startsWith('scripts/')],
  ['Documentation (`docs`)', (f) => f.startsWith('docs/')],
  ['`package-lock.json` (generated)', (f) => f === 'package-lock.json'],
  ['Configuration and other', () => true],
]
const areaOf = (f) => areas.find(([, test]) => test(f.file))[0]
const byArea = group(text, areaOf)
const written = text.filter((f) => f.file !== 'package-lock.json')

const report = `
**${n(files.length)} files** are tracked besides this README: ${n(text.length)} text files and ${n(binary.length)} images.

${table('Total', [['All text files', text], ['Without the generated `package-lock.json`', written]])}

### By area

${table('Area', areas.map(([name]) => [name, byArea[name] || []]).filter(([, list]) => list.length))}

### By file type

${table('Type', groupBy(text, (f) => `\`${extname(f.file) || 'no extension'}\``))}

<details>
<summary><strong>Every file</strong></summary>

| File | Lines | Words | Characters |
| --- | ---: | ---: | ---: |
${text.map((f) => `| \`${f.file}\` | ${n(f.lines)} | ${n(f.words)} | ${n(f.characters)} |`).join('\n')}
${binary.map((f) => `| \`${f.file}\` | image | – | ${n(f.bytes)} bytes |`).join('\n')}

</details>
`
const readme = readFileSync('README.md', 'utf8')
const [before, rest] = [readme.slice(0, readme.indexOf(START)), readme.slice(readme.indexOf(END))]
if (!readme.includes(START) || !readme.includes(END)) throw new Error(`README.md needs ${START} and ${END}`)
writeFileSync('README.md', `${before}${START}\n${report}\n${rest}`)
console.log(`${files.length} files, ${sum(text).join(' / ')} lines / words / characters`)

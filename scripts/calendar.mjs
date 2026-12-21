// Accept two public GitHub contribution calendars, never repository or event data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {personal, work} = JSON.parse(readFileSync(0, 'utf8'))
const days = calendar => {
  const entries = calendar.weeks.flatMap(week => week.contributionDays)
  const result = new Map()
  for (const {date, contributionCount} of entries) {
    assert.equal(new Date(date).toISOString().slice(0, 10), date)
    assert(Number.isSafeInteger(contributionCount) && contributionCount >= 0)
    assert(!result.has(date))
    result.set(date, contributionCount)
  }
  assert.equal(entries.reduce((sum, d) => sum + d.contributionCount, 0), calendar.totalContributions)
  return result
}
const mine = days(personal)
const team = days(work)
const dates = [...mine.keys()].sort()
assert.deepEqual(dates, [...team.keys()].sort())
assert(dates.length >= 365 && dates.length <= 367)
const first = new Date(dates[0])
const last = new Date(dates.at(-1))
assert.equal(last - first, (dates.length - 1) * 86400000)

const number = n => n.toLocaleString('en-US')
const formatDate = d => d.toLocaleDateString('en-GB', {dateStyle:'medium', timeZone:'UTC'})
const total = number(personal.totalContributions + work.totalContributions)
const period = formatDate(first) + ' – ' + formatDate(last)
const palette = ['#292844','#7356a2','#ba64ab','#eb797e','#ffb066','#ffdd82']
const thresholds = [1, 5, 10, 20, 40]
const columns = Math.ceil((dates.length + first.getUTCDay()) / 7)
const width = columns * 15 + 45
const cells = []
for (const [i, date] of dates.entries()) {
  const day = new Date(date)
  const col = Math.floor((i + first.getUTCDay()) / 7)
  const x = 24 + col * 15
  const y = 104 + day.getUTCDay() * 15
  const count = mine.get(date) + team.get(date)
  const level = thresholds.filter(min => count >= min).length
  if (day.getUTCDate() === 1 && col <= columns - 3) {
    const month = day.toLocaleDateString('en-US', {month:'short', timeZone:'UTC'})
    cells.push(`<text x="${x}" y="94">${month}</text>`)
  }
  cells.push(`<rect x="${x}" y="${y}" width="12" height="12" rx="2" fill="${palette[level]}"><title>${date} · ${count}</title></rect>`)
}

console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 236" width="${width}" height="236" role="img" aria-labelledby="title description">
  <title id="title">${total} contributions across two GitHub accounts</title>
  <desc id="description">${period}. @ayush221b contributed ${number(personal.totalContributions)} and @ayushflow contributed ${number(work.totalContributions)}. Each square adds the public counts for one day.</desc>
  <rect width="100%" height="100%" rx="12" fill="#100f25"/>
  <g font-family="Arial, sans-serif" fill="#fff6de">
    <text x="24" y="36" font-size="24" font-weight="bold">${total} contributions</text>
    <text x="${width-24}" y="35" text-anchor="end" font-size="17">${period}</text>
    <text x="24" y="62" font-size="17" fill="#d7d4eb">@ayush221b · ${number(personal.totalContributions)}<tspan dx="28">@ayushflow · ${number(work.totalContributions)}</tspan></text>
    <g font-size="14" fill="#c7c4df">${cells.join('\n')}</g>
    <g transform="translate(${width-186} 50)" font-size="14" fill="#d7d4eb">
      <text x="0" y="11">Less</text>
      ${palette.map((color,i) => `<rect x="${39+15*i}" width="12" height="12" rx="2" fill="${color}"/>`).join('')}
      <text x="134" y="11">More</text>
    </g>
  </g>
</svg>`)

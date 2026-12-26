export async function post(path, body) {
  let res
  try {
    res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('Skim couldn’t connect. Check your internet and try again.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error || (res.status === 429 && 'You’ve asked a lot in a short time. Please try again in 10 minutes.') || 'Something went wrong. Please try again in a moment.')
  return data
}

const icsText = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

export async function addToCalendar(title, note, date) {
  const day = date.replace(/-/g, '')
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10).replace(/-/g, '')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Skim//EN', 'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@skim`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${icsText(title)}`, `DESCRIPTION:${icsText(note)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:-P7D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
  const file = new File([ics], 'reminder.ics', { type: 'text/calendar' })
  // An installed iPhone app can't download files, but it can hand them to Calendar through the share sheet.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((err) => { if (err.name !== 'AbortError') throw err })
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

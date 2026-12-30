// A narrow post-extraction check on English policy clauses, not legal analysis.
function compare(claim, source) {
  if (!source?.trim() || !claim?.trim()) return {state:'missing', changes:[]}
  const words = s => s.trim().split(/\s+/)
  const a = words(claim), b = words(source)
  let start = 0, end = 0
  while (start < Math.min(a.length,b.length) && a[start]===b[start]) start++
  if (start === a.length && start === b.length) return {state:'same',changes:[]}
  while (end+start < Math.min(a.length,b.length) && a.at(-1-end)===b.at(-1-end)) end++
  return {state:'review',changes:[{claim:a.slice(start,a.length-end).join(' '),source:b.slice(start,b.length-end).join(' ')}]}
}
function confirmReview(record, reviewer, reason) {
  if (!reviewer.trim() || !reason.trim()) throw Error('请填写复核人和处理理由')
  return {...record,reviewer:reviewer.trim(),reason:reason.trim()}
}
if (typeof module !== 'undefined') module.exports={compare,confirmReview}

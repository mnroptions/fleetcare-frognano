// Stand-in for the AI server in the checks. "TOOL name {json}" makes it call that tool, then it repeats the tool result.
let n = 0
Bun.serve({ port: 9181, hostname: '127.0.0.1', async fetch(q) {
  const say = (m: object) => Response.json({ id: 'x', object: 'chat.completion', choices: [{ index: 0, finish_reason: 'tool_calls' in m ? 'tool_calls' : 'stop', message: { role: 'assistant', content: null, ...m } }] })
  if (q.headers.get('authorization') !== 'Bearer test-key' || !q.url.endsWith('/v1/chat/completions')) return Response.json({ error: 'wrong path or key' }, { status: 401 })
  const b: any = await q.json(), last = b.messages.at(-1), user = b.messages.findLast((m: any) => m.role === 'user')?.content || '', call = (name: string, args: string) => say({ tool_calls: [{ id: 'call_' + ++n, type: 'function', function: { name, arguments: args } }] })
  if (b.messages[0]?.role !== 'system' || !(b.tools?.length >= 4)) return Response.json({ error: 'system message or tools missing' }, { status: 400 })
  if (user === 'FAIL') return Response.json({ error: 'down' }, { status: 500 })
  if (user === 'LOOP') return call('get_summary', '{}')
  if (user === 'HTML') return say({ content: '<b id="injected">bold</b>' })
  if (last.role === 'tool') return say({ content: 'Result: ' + String(last.content).slice(0, 6000) })
  const m = /^TOOL (\w+) (.*)$/s.exec(user); return m ? call(m[1]!, m[2]!) : say({ content: 'Hello, I am Axle.' })
} })

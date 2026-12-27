# Working syntax for the installed versions (examples only, not part of the app)

## Drizzle with bun:sqlite
Column types come from `drizzle-orm/sqlite-core`; only `text`, `integer`, `real` and `blob` exist (no boolean, no dateTime). `drizzle` comes from `drizzle-orm/bun-sqlite`. There is no migration tool here: create tables with plain SQL.
```ts
import { Database } from 'bun:sqlite'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { and, eq, like } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
export const books = sqliteTable('books', { id: integer('id').primaryKey({ autoIncrement: true }), title: text('title').notNull(), kind: text('kind', { enum: ['novel', 'comic'] }).notNull(), soldAt: text('sold_at') })
const sqlite = new Database('/tmp/example.sqlite', { create: true })
sqlite.exec(`CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, kind TEXT NOT NULL, sold_at TEXT)`)
export const db = drizzle(sqlite)
const book = db.insert(books).values({ title: 'A', kind: 'novel' }).returning().get()
const list = db.select().from(books).where(and(eq(books.kind, 'novel'), like(books.title, '%A%'))).orderBy(books.title).all()
db.update(books).set({ title: 'B' }).where(eq(books.id, book.id)).run()
db.delete(books).where(eq(books.id, book.id)).run()
// plain SQL: get() returns one row or null, all() returns an array; statements are never closed or freed
const count = (sqlite.query('SELECT count(*) AS n FROM books').get() as { n: number }).n
const novels = sqlite.query('SELECT title FROM books WHERE kind = ?').all('novel') as { title: string }[]
sqlite.query('INSERT INTO books (title, kind) VALUES (?, ?)').run('C', 'comic')
```

## Hono 5 and Zod 4
```ts
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
type Env = { Variables: { reader: { name: string } } }
const needsReader = createMiddleware<Env>(async (c, next) => { const name = getCookie(c, 'reader'); if (!name) return c.json({ error: 'Sign in first' }, 401); c.set('reader', { name }); await next() })
const bookInput = z.object({ title: z.string().trim().min(1).max(40), pages: z.number().int().min(1).default(100), day: z.iso.date().nullable().default(null) })
export const app = new Hono<Env>()
app.onError((err, c) => err instanceof HTTPException ? c.json({ error: err.message }, err.status) : c.json({ error: 'Server error' }, 500))
app.use('/books/*', needsReader)
app.post('/books/new', async c => {
  const json = await c.req.json().catch(() => undefined)          // malformed JSON becomes undefined, so the check below gives 400
  const input = bookInput.safeParse(json)
  if (!input.success) return c.json({ error: input.error.issues[0]?.message ?? 'Invalid input' }, 400)
  setCookie(c, 'last', input.data.title, { httpOnly: true, sameSite: 'Lax', path: '/', maxAge: 60 })
  return c.json(input.data, 201)
})
app.get('/books/:id', c => c.json({ id: Number(c.req.param('id')), q: c.req.query('q') ?? '', by: c.get('reader').name }))
// start: const server = Bun.serve({ port: 8080, hostname: '0.0.0.0', fetch: app.fetch })
// a file: new Response(Bun.file('dist/index.html'))   passwords: await Bun.password.hash(p), await Bun.password.verify(p, hash)
```
Test without a server: `const res = await app.request('/books/1', { headers: { Cookie: 'reader=x' } })`, then `expect(res.status).toBe(200)` with `import { expect, test } from 'bun:test'`.

## Client build with Tailwind 4
```ts
// build.ts
import tailwind from 'bun-plugin-tailwind'
const result = await Bun.build({ entrypoints: ['./src/client/index.html'], outdir: './dist', minify: true, plugins: [tailwind] })
if (!result.success) { console.error(result.logs); process.exit(1) }
```
index.html links `./styles.css` and has `<script type="module" src="./main.tsx"></script>`. styles.css:
```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));
@theme { --color-brand: #0f766e; }
```
There is no tailwind.config file. `class="dark"` on `<html>` switches to dark mode.

## React 19, React Router 8, TanStack Query 5, Recharts 3
```tsx
import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router'
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BookOpen } from 'lucide-react'
function Books() {
  const cache = useQueryClient(), dialog = useRef<HTMLDialogElement>(null)
  const books = useQuery({ queryKey: ['books'], queryFn: async () => (await fetch('/books')).json() as Promise<{ title: string; pages: number }[]> })
  const add = useMutation({ mutationFn: (title: string) => fetch('/books/new', { method: 'POST', body: JSON.stringify({ title }) }), onSuccess: () => cache.invalidateQueries({ queryKey: ['books'] }) })
  if (books.isPending) return <p>Loading</p>
  if (books.isError) return <p>{books.error.message}</p>
  return <main><BookOpen size={16} aria-hidden /><button onClick={() => dialog.current?.showModal()}>Add</button>
    <ResponsiveContainer width="100%" height={260}><BarChart data={books.data}><XAxis dataKey="title" /><YAxis /><Tooltip /><Bar dataKey="pages" fill="var(--color-brand)" /></BarChart></ResponsiveContainer>
    <dialog ref={dialog}><form method="dialog" onSubmit={() => add.mutate('New')}><label>Title <input name="title" /></label><button>Save</button></form></dialog></main>
}
export function Example() { return <QueryClientProvider client={new QueryClient()}><BrowserRouter><NavLink to="/books">Books</NavLink><Routes><Route path="/books" element={<Books />} /></Routes></BrowserRouter></QueryClientProvider> }
```
`useMutation` and `useQuery` return objects, not functions: call `add.mutate(value)`, or `await add.mutateAsync(value)` to wait. `mutationFn` takes exactly one argument, so pass an object for several values.


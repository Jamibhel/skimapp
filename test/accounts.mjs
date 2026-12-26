// Sign-in, saving and firestore.rules, on Firebase's local emulators. Run it with `npm run test:accounts`.
// It builds the site to talk to the emulators, so build again before using that build for anything else.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, initializeAuth, inMemoryPersistence } from 'firebase/auth'
import * as store from 'firebase/firestore/lite'
import { chromium, devices } from 'playwright-core'

const PORT = 3124
const base = `http://127.0.0.1:${PORT}`
const env = {
  ...process.env, NODE_ENV: 'production', CLOUDFLARE_ACCOUNT_ID: 'test', CLOUDFLARE_AI_TOKEN: 'test',
  FAKE_AI_LOG: path.join(mkdtempSync(path.join(tmpdir(), 'skim-')), 'ai.log'),
  NEXT_PUBLIC_FIREBASE_API_KEY: 'test', NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'demo-skim.firebaseapp.com',
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'demo-skim', NEXT_PUBLIC_FIREBASE_APP_ID: 'test', NEXT_PUBLIC_FIREBASE_EMULATOR: '127.0.0.1',
}
const step = async (name, run) => { await run(); console.log(`ok  ${name}`) }

// Two people, talking to the database directly, as an attacker would.
const person = async (name) => {
  const app = initializeApp({ apiKey: 'test', projectId: 'demo-skim' }, name)
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = store.getFirestore(app)
  store.connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const { user } = await createUserWithEmailAndPassword(auth, `${name}-${Date.now()}@example.com`, 'a long password')
  return { db, uid: user.uid }
}
const denied = (promise, why) => assert.rejects(promise, { code: 'permission-denied' }, why)

await step('firestore.rules keep each person to their own reviews', async () => {
  const ada = await person('ada')
  const musa = await person('musa')
  const item = { name: 'Lease', data: { text: 'x' }, createdAt: store.serverTimestamp() }
  const mine = (who, kind = 'reviews') => store.collection(who.db, 'users', who.uid, kind)
  const adas = (who) => store.collection(who.db, 'users', ada.uid, 'reviews')
  const { id } = await store.addDoc(mine(ada), item)
  await store.addDoc(mine(ada, 'comparisons'), item)
  assert.equal((await store.getDocs(mine(ada))).size, 1)

  const visitorApp = initializeApp({ apiKey: 'test', projectId: 'demo-skim' }, 'visitor')
  const visitor = { db: store.getFirestore(visitorApp) }
  store.connectFirestoreEmulator(visitor.db, '127.0.0.1', 8080)
  for (const other of [musa, visitor]) {
    await denied(store.getDocs(adas(other)), 'list')
    await denied(store.getDoc(store.doc(adas(other), id)), 'read')
    await denied(store.addDoc(adas(other), item), 'add')
    await denied(store.deleteDoc(store.doc(adas(other), id)), 'delete')
    await denied(store.getDocs(store.collectionGroup(other.db, 'reviews')), 'read everyone')
  }
  await denied(store.setDoc(store.doc(adas(ada), id), item), 'edit')
  await denied(store.addDoc(mine(ada, 'plans'), item), 'another folder')
  await denied(store.setDoc(store.doc(ada.db, 'users', ada.uid), { plan: 'pro' }), 'profile')
  await denied(store.addDoc(mine(ada), { ...item, extra: 1 }), 'extra field')
  await denied(store.addDoc(mine(ada), { ...item, createdAt: new Date(0) }), 'false date')
  await denied(store.addDoc(mine(ada), { ...item, name: 'x'.repeat(201) }), 'long name')
  await store.deleteDoc(store.doc(adas(ada), id))
  assert.equal((await store.getDocs(mine(ada))).size, 0)
})

const build = spawnSync('npm', ['run', 'build'], { env, encoding: 'utf8' })
assert.equal(build.status, 0, build.stderr)
const server = spawn('node', ['--import', './test/fake-ai.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', PORT], { env, stdio: 'ignore' })
let browser
try {
  for (let i = 0; !(await fetch(base).then((r) => r.ok, () => false)); i++) {
    if (i > 60) throw new Error('The site did not start.')
    await new Promise((r) => setTimeout(r, 250))
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
  const phone = await browser.newContext({ ...devices['iPhone 15'], defaultBrowserType: undefined })
  const page = await phone.newPage()
  page.setDefaultTimeout(10000)
  const problems = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('dialog', (d) => d.accept()) // "Delete this from your vault?"
  const snap = (name) => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `${name}.png`) })
  const button = (name, exact = true) => page.getByRole('button', { name, exact })
  const form = page.locator('.modal-form')
  const email = `person-${Date.now()}@example.com`
  const fill = async (password) => {
    await page.getByLabel('Email address').fill(email)
    await page.locator('#auth-password').fill(password)
    await form.locator('[type=submit]').click()
  }

  await step('creates an account and stays signed in', async () => {
    await page.goto(base)
    await button('Sign in').click()
    await snap('sign-in')
    await page.locator('.modal-tabs').getByText('Create account').click()
    await fill('a long password')
    await button('📁 My Vault').waitFor()
    await page.reload()
    await button('📁 My Vault').waitFor()
  })

  await step('saves a review only when asked, then opens and deletes it', async () => {
    await page.locator('input[type=file]:not([capture])').setInputFiles('test/files/lease.pdf')
    await page.getByText('Renews by itself').waitFor()
    await button('📁 My Vault').click()
    await page.getByText('No saved reviews yet.').waitFor()
    await button('Close vault').click()
    await button('Save to my vault').click()
    await button('Saved').waitFor()
    await page.reload()
    await button('📁 My Vault').click()
    await page.locator('.vault-item-title').waitFor()
    await snap('vault')
    await page.locator('.vault-item-title').click()
    await page.getByText('Renews by itself').waitFor()
    await button('📁 My Vault').click()
    await page.locator('.vault-list button').first().click()
    await page.getByText('No saved reviews yet.').waitFor()
    await button('Close vault').click()
  })

  await step('saves and opens a comparison', async () => {
    await page.reload()
    await button('Compare versions', false).click()
    const pickers = page.locator('input[type=file]:not([capture])')
    await pickers.nth(1).setInputFiles('test/files/lease.pdf')
    await pickers.nth(0).setInputFiles('test/files/lease.pdf')
    await page.locator('main .btn-primary, .btn-compare').last().click()
    await page.getByText('The fee went up.').first().waitFor()
    await button('Save to my vault').click()
    await button('Saved').waitFor()
    await page.reload()
    await button('📁 My Vault').click()
    await page.locator('.drawer-tab').nth(1).click()
    await page.locator('.vault-item-title').click()
    await page.getByText('The fee went up.').first().waitFor()
  })

  await step('shows a review in the vault while it is still saving', async () => {
    await page.goto(base)
    await page.locator('input[type=file]:not([capture])').setInputFiles('test/files/lease.pdf')
    await page.getByText('Renews by itself').waitFor()
    await page.route(/documents:commit/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue() })
    await button('Save to my vault').click()
    await button('📁 My Vault').click()
    await page.locator('.vault-item-title').waitFor()
    await page.unroute(/documents:commit/)
    await button('Close vault').click()
  })

  await step('clears an open review when signing out', async () => {
    await button('📁 My Vault').click()
    await page.locator('.vault-item-title').first().click()
    await page.getByText('Renews by itself').waitFor()
    await button('Sign out').click()
    await button('Sign in').waitFor()
    await page.getByText('Renews by itself').waitFor({ state: 'detached' })
    await page.getByText('Know what you’re').waitFor()
    await button('Sign in').click()
    await fill('a long password')
    await button('📁 My Vault').waitFor()
  })

  await step('signs out while another Skim tab is asleep', async () => {
    // Android can freeze a background tab in the middle of reading Firebase's database, which locks it for every other tab.
    const asleep = await page.context().newPage()
    await asleep.goto(base + '/offline.html')
    await asleep.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('firebaseLocalStorageDb', 1)
      open.onerror = () => reject(open.error)
      open.onupgradeneeded = () => open.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' })
      open.onsuccess = () => {
        const store = open.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage')
        const hold = () => { store.count().onsuccess = hold; resolve() }
        hold()
      }
    }))
    await page.bringToFront()
    await button('Sign out').click()
    await button('Sign in').waitFor({ timeout: 8000 })
    await button('Sign in').click()
    await fill('a long password')
    await button('📁 My Vault').waitFor()
    await asleep.close()
  })

  await step('signs out and in, with clear errors', async () => {
    await button('Sign out').click()
    await button('Sign in').click()
    await fill('the wrong one')
    await page.getByText('don’t match an account').waitFor()
    await fill('a long password')
    await button('📁 My Vault').waitFor()
    await button('Sign out').click()
    await button('Sign in').click()
    await button('Forgot password?').click()
    await page.getByLabel('Email address').fill(email)
    await button('Send reset link').click()
    await page.getByText('a reset link is on its way').waitFor()
  })

  await step('leaves Google out of the iPhone Home Screen app', async () => {
    assert.equal(await page.locator('.btn-google-auth').count(), 1)
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
    await page.reload()
    await button('Sign in').click()
    await form.waitFor()
    assert.equal(await page.locator('.btn-google-auth').count(), 0)
  })
  assert.deepEqual(problems, [])
} catch (err) {
  await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(tmpdir(), 'skim-failed.png') })
  throw err
} finally {
  await browser?.close()
  server.kill()
}

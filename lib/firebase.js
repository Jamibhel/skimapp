'use client'

// Accounts and saved reviews, on Firebase's free plan. Loaded only in the browser.
// These values are public by design. firestore.rules is what keeps people's reviews private.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const emulator = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR // tests only

// Without a Firebase project, Skim still reviews contracts, and the sign-in button is hidden.
export const accountsOn = Boolean(config.apiKey && config.projectId)

let loading
function load() {
  loading ??= (async () => {
    const [{ initializeApp }, auth, store] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')])
    const app = initializeApp(config)
    // Firebase normally keeps the sign-in in IndexedDB, which a sleeping Skim tab can lock, so that signing out fails.
    const session = auth.initializeAuth(app, {
      persistence: auth.browserLocalPersistence,
      popupRedirectResolver: auth.browserPopupRedirectResolver,
    })
    const db = store.getFirestore(app)
    if (emulator) {
      auth.connectAuthEmulator(session, `http://${emulator}:9099`, { disableWarnings: true })
      store.connectFirestoreEmulator(db, emulator, 8080)
    }
    return { auth, store, session, db }
  })()
  loading.catch(() => { loading = undefined }) // so a dropped connection can be retried
  return loading
}

const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match an account.',
  'auth/wrong-password': 'That email and password don’t match an account.',
  'auth/user-not-found': 'That email and password don’t match an account.',
  'auth/email-already-in-use': 'There’s already an account with that email. Sign in instead.',
  'auth/invalid-email': 'Check the email address.',
  'auth/weak-password': 'Use a longer password.',
  'auth/password-does-not-meet-requirements': 'Use a longer password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for Skim, or use your email.',
  'auth/network-request-failed': 'Skim couldn’t connect. Check your internet and try again.',
  'auth/user-disabled': 'This account has been turned off.',
}

async function attempt(run) {
  try {
    return await run(await load())
  } catch (err) {
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return null
    console.error('Account problem:', err.code || err.message)
    throw new Error(MESSAGES[err.code] || 'That didn’t work. Please try again in a moment.')
  }
}

// Calls back with the person who is signed in, or null, now and whenever it changes.
export function watchUser(callback) {
  if (!accountsOn) return () => {}
  let stop
  let ended = false
  load().then(({ auth, session }) => { if (!ended) stop = auth.onAuthStateChanged(session, callback) })
    .catch((err) => console.error('Accounts didn’t load:', err.message))
  return () => { ended = true; stop?.() }
}

export const signIn = (email, password) => attempt(({ auth, session }) => auth.signInWithEmailAndPassword(session, email, password))
export const signUp = (email, password) => attempt(({ auth, session }) => auth.createUserWithEmailAndPassword(session, email, password))
export const signInWithGoogle = () => attempt(({ auth, session }) => auth.signInWithPopup(session, new auth.GoogleAuthProvider()))
export const resetPassword = (email) => attempt(({ auth, session }) => auth.sendPasswordResetEmail(session, email))
export const signOut = () => attempt(({ auth, session }) => auth.signOut(session))

// Saved items live under the person's own id: users/{uid}/reviews and users/{uid}/comparisons.
const folder = ({ store, session, db }, kind) => store.collection(db, 'users', session.currentUser.uid, kind)

let saving // so the vault can wait for a review that is still being saved

export function saveItem(kind, name, data) {
  const save = attempt((f) => f.store.addDoc(folder(f, kind), {
    name: name.slice(0, 200),
    data: JSON.parse(JSON.stringify(data)), // Firestore refuses undefined values
    createdAt: f.store.serverTimestamp(),
  }))
  saving = save.catch(() => {})
  return save
}

export const listItems = (kind) => attempt(async (f) => {
  await saving
  const { docs } = await f.store.getDocs(f.store.query(folder(f, kind), f.store.orderBy('createdAt', 'desc'), f.store.limit(100)))
  return docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt.toDate() }))
})

export const deleteItem = (kind, id) => attempt((f) => f.store.deleteDoc(f.store.doc(folder(f, kind), id)))

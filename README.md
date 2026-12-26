# Skim

Photograph or upload a contract and see what to watch for, in plain words. Works in any browser, and installs on iPhone and Android from the browser.

- Reads PDF, Word (.docx), TXT, photos and scanned PDFs. Photos and scans must be in English.
- Files and photos are read on the person's device. Only the text goes to the server, and from there to one AI service.
- Text is stored only when a signed-in person saves a review.
- On Android, Skim appears in the share menu of other apps once it's installed. iPhones don't offer this to web apps.

## Run and test

    npm install
    cp .env.example .env.local   # then fill it in
    npm run dev
    npm run build && npm test    # phone-sized Chrome, with a stand-in for the AI service
    npm run test:accounts        # sign-in, saving and firestore.rules, on Firebase's local emulators (needs Java and firebase-tools; run the build again afterwards)

## Put it online

1. Create a Firebase project on the free Spark plan. Turn on Email/Password and Google under Authentication, add the site's address under Authorized domains, create a Firestore database, and publish `firestore.rules`.
2. Add the values in `.env.example` to the hosting service. The build command must be `npm run build`, because it also copies the photo reader into `public/vendor`.
3. Deploy again after changing a value: the privacy note is written when the site is built.

## AI service

Skim uses the first service in `.env.example` that has a key, and never falls back to another. On Google's free plan, Google may read and learn from what people send; the app says so when that key is in use.

## Limits

- 20 reviews, 20 comparisons and 40 questions an hour for each internet address, counted separately by each copy of the server. A Vercel firewall rate limit on `/api/` covers all copies in one region: 20 requests in 10 minutes for each address.
- Without the Firebase values, sign-in is hidden and reviews still work.
- 250,000 characters a document, 25 MB a file, 15 pages for a scanned PDF.
- `lib/rules.js` is a copy of the desktop app's local rules. Re-check them regularly.

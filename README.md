# COURT — deployment guide (no coding experience needed)

This folder is a ready-to-deploy website. Follow these steps in order.

## Step 1 — Set up Firebase (so your case data is shared and saved)

1. Go to https://console.firebase.google.com and sign in with any Google account.
2. Click "Add project", name it anything (e.g. "court-app"), and finish creation.
3. On the project home page, click the web icon `</>` to register a web app. Name it anything.
4. Firebase will show you a code block called `firebaseConfig` with values like `apiKey`, `authDomain`, etc.
   Copy those values into `src/firebase.js` in this folder, replacing the `PASTE_YOUR_..._HERE` placeholders.
5. In the left sidebar, go to Build -> Firestore Database -> Create database -> choose "Start in test mode" -> pick any location -> Enable.

That's it for Firebase — this is what lets all 3 of you see the same case list.

## Step 2 — Put this project on GitHub

1. Create a free account at https://github.com if you don't have one.
2. Click "New repository", name it "court-app", keep it Private, and create it.
3. On the new repo page, click "uploading an existing file" and drag in every file/folder from this project (keep the `src` folder structure intact).
4. Commit the files.

## Step 3 — Deploy with Vercel (this gives you the live website link)

1. Create a free account at https://vercel.com — you can sign up directly with your GitHub account.
2. Click "Add New" -> "Project", then select the "court-app" repository you just created.
3. Leave all settings as default and click "Deploy".
4. After about a minute, Vercel gives you a live link like `court-app-yourname.vercel.app`.

Share that link with your friend and office members — that's your real, working website.

## Step 4 — Change the office passcode

Open `src/App.jsx`, find this line near the top:

    const OFFICE_PASSCODE = "court1";

Change `"court1"` to whatever passcode you want your office to use, then re-upload that file to GitHub — Vercel will automatically redeploy with the new passcode within a minute.

## If you get stuck

Any of these steps can also be handed to a freelance developer for a small one-time task — the hard part (the actual app) is already built.

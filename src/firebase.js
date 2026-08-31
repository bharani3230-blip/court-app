import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

// 1. Go to https://console.firebase.google.com
// 2. Click "Add project" and give it any name (e.g. "court-app")
// 3. Once created, click the web icon (</>) to add a web app
// 4. Copy the firebaseConfig object it shows you and paste the values below
// 5. In the left sidebar, go to "Build" -> "Firestore Database" -> "Create database"
//    Choose "Start in test mode" (fine for a small private office tool)
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "PASTE_YOUR_AUTH_DOMAIN_HERE",
  projectId: "PASTE_YOUR_PROJECT_ID_HERE",
  storageBucket: "PASTE_YOUR_STORAGE_BUCKET_HERE",
  messagingSenderId: "PASTE_YOUR_SENDER_ID_HERE",
  appId: "PASTE_YOUR_APP_ID_HERE",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

const DOC_REF = () => doc(db, "court-app", "cases");

export async function loadCases() {
  try {
    const snap = await getDoc(DOC_REF());
    return snap.exists() ? snap.data().value : null;
  } catch (e) {
    console.error("Failed to load cases:", e);
    return null;
  }
}

export async function saveCases(jsonString) {
  try {
    await setDoc(DOC_REF(), { value: jsonString });
    return true;
  } catch (e) {
    console.error("Failed to save cases:", e);
    return false;
  }
}

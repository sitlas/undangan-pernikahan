import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { firebaseConfig } from "./config.js";

const local = ["localhost", "127.0.0.1"].includes(location.hostname);

// Saat dijalankan lokal dengan `firebase emulators:start`, pakai emulator
// supaya data uji tidak masuk ke database asli.
const config = local && firebaseConfig.projectId === "GANTI"
  ? { ...firebaseConfig, projectId: "demo-undangan", apiKey: "demo-key" }
  : firebaseConfig;

export const app = initializeApp(config);
export const db = getFirestore(app);
export const auth = getAuth(app);

if (local) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Handled securely and initialized client-side
const firebaseConfig = {
  apiKey: "AIzaSyD89qpmQBYnktAy8diVvuryb60pMwACuI0",
  authDomain: "smart-fabric-2wh20.firebaseapp.com",
  projectId: "smart-fabric-2wh20",
  storageBucket: "smart-fabric-2wh20.firebasestorage.app",
  messagingSenderId: "1074994586541",
  appId: "1:1074994586541:web:0e4c8db45d4303282f7724"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Use custom db setting with the custom firestoreDatabaseId from config
export const db = getFirestore(app, "ai-studio-5e51824a-6c0e-4e56-95aa-f1d21a9ea56b");

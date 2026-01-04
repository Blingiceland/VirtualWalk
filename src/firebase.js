import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBfNUj6DE31Hiars9RDr-5Jrt-FGZUNQXg",
    authDomain: "virtualwalk-2a008.firebaseapp.com",
    projectId: "virtualwalk-2a008",
    storageBucket: "virtualwalk-2a008.firebasestorage.app",
    messagingSenderId: "341066051634",
    appId: "1:341066051634:web:fade42c101c2754b8f4c2b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services for use in components
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

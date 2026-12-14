// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC-icpWCA3HxzkuHGIo1Py_ArLgdN_grJM",
  authDomain: "campuslostandfound-a0c4d.firebaseapp.com",
  projectId: "campuslostandfound-a0c4d",
  storageBucket: "campuslostandfound-a0c4d.firebasestorage.app",
  messagingSenderId: "496468063333",
  appId: "1:496468063333:web:204d68abf31007d608828c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
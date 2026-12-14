// services/itemService.ts
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export type ItemStatus = "Lost" | "Found";

export interface ItemInput {
  title: string;
  location: string;
  contact: string;
  status: ItemStatus;
}

export interface LostFoundItem extends ItemInput {
  id: string;
  createdAt?: Timestamp | null;
}

const COLLECTION_NAME = "lost_items";
const itemsCollectionRef = collection(db, COLLECTION_NAME);

// CREATE
export const addItem = async ({
  title,
  location,
  contact,
  status,
}: ItemInput): Promise<string> => {
  const docRef = await addDoc(itemsCollectionRef, {
    title: title.trim(),
    location: location.trim(),
    contact: contact.trim(),
    status: status || "Lost",
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// READ (real-time)
export const subscribeToItems = (
  onData: (items: LostFoundItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe => {
  const q = query(itemsCollectionRef, orderBy("createdAt", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const itemsList: LostFoundItem[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<LostFoundItem, "id">),
      }));
      onData(itemsList);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
};

// UPDATE (full edit)
export const updateItem = async (
  id: string,
  { title, location, contact, status }: ItemInput
): Promise<void> => {
  await updateDoc(doc(db, COLLECTION_NAME, id), {
    title: title.trim(),
    location: location.trim(),
    contact: contact.trim(),
    status,
  });
};

// UPDATE (status toggle)
export const toggleItemStatus = async (
  id: string,
  currentStatus: ItemStatus
): Promise<void> => {
  const nextStatus: ItemStatus = currentStatus === "Lost" ? "Found" : "Lost";
  await updateDoc(doc(db, COLLECTION_NAME, id), { status: nextStatus });
};

// DELETE
export const deleteItem = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
};
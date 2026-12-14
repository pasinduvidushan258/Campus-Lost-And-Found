// app/index.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../services/itemService";

type FilterOption = "All" | ItemStatus;

export default function HomeScreen() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterOption>("All");

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter((i) => i.status === "Lost").length;
  const foundCount = items.filter((i) => i.status === "Found").length;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert("Missing Fields", "Please fill in all fields before saving.");
      return;
    }
    try {
      setSubmitting(true);
      if (editingId) {
        await updateItem(editingId, { title, location, contact, status });
      } else {
        await addItem({ title, location, contact, status });
      }
      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "Lost";

    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={[styles.badge, isLost ? styles.badgeLost : styles.badgeFound]}>
            {item.status}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={16} color="#64748b" />
          <Text style={styles.infoText}>{item.location}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={16} color="#64748b" />
          <Text style={styles.infoText}>{item.contact}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <TouchableOpacity style={styles.toggleButton} onPress={() => handleToggleStatus(item)}>
            <Ionicons
              name={isLost ? "checkmark-circle-outline" : "help-circle-outline"}
              size={16}
              color="#2563eb"
            />
            <Text style={styles.toggleText}>Mark as {isLost ? "Found" : "Lost"}</Text>
          </TouchableOpacity>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.iconButton} onPress={() => openEditModal(item)}>
              <Ionicons name="create-outline" size={18} color="#475569" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconButton, styles.deleteButton]}
              onPress={() => handleDelete(item)}
            >
              <Ionicons name="trash-outline" size={18} color="#dc2626" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Fixed header */}
      <View style={styles.row}>
        <View>
          <Text style={styles.heading}>Campus Lost & Found</Text>
          <Text style={styles.subheading}>Live Cloud Sync via Firebase</Text>
        </View>
        <TouchableOpacity style={styles.postButton} onPress={openCreateModal}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.postText}>Post</Text>
        </TouchableOpacity>
      </View>

      {/* Fixed stats */}
      <View style={styles.stats}>
        <View style={[styles.statBox, { backgroundColor: "#fef2f2" }]}>
          <Text style={[styles.statNumber, { color: "#dc2626" }]}>{lostCount}</Text>
          <Text style={styles.statLabel}>Lost Items</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: "#f0fdf4" }]}>
          <Text style={[styles.statNumber, { color: "#16a34a" }]}>{foundCount}</Text>
          <Text style={styles.statLabel}>Found Items</Text>
        </View>
      </View>

      {/* Fixed filter chips */}
      <View style={styles.filters}>
        {(["All", "Lost", "Found"] as FilterOption[]).map((option) => (
          <TouchableOpacity
            key={option}
            style={[styles.chip, filter === option && styles.chipActive]}
            onPress={() => setFilter(option)}
          >
            <Text style={[styles.chipText, filter === option && styles.whiteText]}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Only this list scrolls */}
      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={styles.loader} />
      ) : (
        <FlatList
          style={styles.list}
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cloud-done-outline" size={56} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>No items posted yet</Text>
              <Text style={styles.subheading}>Tap "+ Post" to add the first notice to Firebase.</Text>
            </View>
          }
        />
      )}

      {/* Create / Edit modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.sheet}>
            <View style={styles.row}>
              <Text style={styles.sheetTitle}>{editingId ? "Edit Notice" : "Post New Notice"}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={26} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              {(["Lost", "Found"] as ItemStatus[]).map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.statusButton,
                    status === option && {
                      backgroundColor: option === "Lost" ? "#dc2626" : "#16a34a",
                      borderColor: "transparent",
                    },
                  ]}
                  onPress={() => setStatus(option)}
                >
                  <Text style={[styles.chipText, status === option && styles.whiteText]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Item Name</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} />
            <Text style={styles.label}>Location</Text>
            <TextInput style={styles.input} value={location} onChangeText={setLocation} />
            <Text style={styles.label}>Contact Number</Text>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              keyboardType="phone-pad"
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.postText}>
                  {editingId ? "Update Notice" : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", paddingHorizontal: 18, paddingTop: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heading: { fontSize: 21, fontWeight: "700", color: "#0f172a" },
  subheading: { fontSize: 13, color: "#64748b", marginTop: 2 },
  postButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  postText: { color: "#fff", fontWeight: "700" },
  stats: { flexDirection: "row", gap: 12, marginTop: 14 },
  statBox: { flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 10 },
  statNumber: { fontSize: 20, fontWeight: "700" },
  statLabel: { fontSize: 12, color: "#475569", marginTop: 2 },
  filters: { flexDirection: "row", gap: 8, marginVertical: 14 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: "#e2e8f0" },
  chipActive: { backgroundColor: "#0f172a" },
  chipText: { fontWeight: "600", color: "#475569" },
  whiteText: { color: "#fff" },
  list: { flex: 1 },
  loader: { marginTop: 60 },
  empty: { alignItems: "center", marginTop: 70 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#334155", marginTop: 10 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    elevation: 2,
  },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: "#0f172a", marginRight: 8 },
  badge: {
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  badgeLost: { backgroundColor: "#fee2e2", color: "#dc2626" },
  badgeFound: { backgroundColor: "#dcfce7", color: "#16a34a" },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  infoText: { color: "#475569" },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 12 },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#eff6ff",
    padding: 9,
    borderRadius: 8,
  },
  toggleText: { color: "#2563eb", fontWeight: "600", fontSize: 13 },
  actions: { flexDirection: "row", gap: 8 },
  iconButton: { backgroundColor: "#f1f5f9", padding: 8, borderRadius: 8 },
  deleteButton: { backgroundColor: "#fef2f2" },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.45)" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: "#0f172a" },
  label: { fontSize: 13, fontWeight: "600", color: "#334155", marginTop: 14, marginBottom: 6 },
  statusRow: { flexDirection: "row", gap: 10 },
  statusButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
  },
  saveButton: {
    backgroundColor: "#2563eb",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 20,
  },
});
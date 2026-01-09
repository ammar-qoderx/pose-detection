import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const exercises = [
  { id: "bicep", name: "Bicep Curl", icon: "💪" },
  { id: "squat", name: "Squat", icon: "🦵" },
  { id: "pushup", name: "Push Up", icon: "🤸" },
  { id: "plank", name: "Plank", icon: "🧘" },
  { id: "lunge", name: "Lunges", icon: "🏃" },
  { id: "shoulder", name: "Shoulder Press", icon: "🏋️" },
  { id: "jumpingjack", name: "Jumping Jacks", icon: "🤾" },
  { id: "situp", name: "Sit-ups", icon: "🧎" },
];

export default function HomeScreen() {
  const router = useRouter();

  const selectExercise = (exerciseId: string) => {
    router.push({
      pathname: "/exercise",
      params: { type: exerciseId }
    } as any);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Select Exercise</Text>
      <Text style={styles.subtitle}>Choose an exercise to analyze</Text>

      <View style={styles.exerciseGrid}>
        {exercises.map((exercise) => (
          <TouchableOpacity
            key={exercise.id}
            style={styles.exerciseCard}
            onPress={() => selectExercise(exercise.id)}
          >
            <Text style={styles.exerciseIcon}>{exercise.icon}</Text>
            <Text style={styles.exerciseName}>{exercise.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>How it works:</Text>
        <Text style={styles.infoText}>1. Select an exercise</Text>
        <Text style={styles.infoText}>2. Upload your workout video</Text>
        <Text style={styles.infoText}>3. Get real-time feedback</Text>
        <Text style={styles.infoText}>4. See your perfection score</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#333",
    marginTop: 40,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 30,
  },
  exerciseGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  exerciseCard: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  exerciseIcon: {
    fontSize: 50,
    marginBottom: 10,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  infoBox: {
    backgroundColor: "#e3f2fd",
    borderRadius: 10,
    padding: 20,
    marginTop: 20,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: "#555",
    marginVertical: 3,
  },
});

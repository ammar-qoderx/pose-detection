import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function ExerciseScreen() {
  const { type } = useLocalSearchParams();
  const router = useRouter();

  const exerciseNames: { [key: string]: string } = {
    bicep: "Bicep Curl",
    squat: "Squat",
    pushup: "Push Up",
    plank: "Plank",
  };

  const startRecording = () => {
    router.push({
      pathname: "/record",
      params: { type: type as string }
    } as any);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{exerciseNames[type as string] || "Exercise"}</Text>
      <Text style={styles.subtitle}>Record your workout with live feedback</Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoIcon}>🎥</Text>
        <Text style={styles.infoTitle}>Live Recording with AI Analysis</Text>
        <Text style={styles.infoText}>
          • Real-time pose detection{'\n'}
          • Live feedback during exercise{'\n'}
          • Instant score and corrections{'\n'}
          • Complete analysis report
        </Text>
      </View>

      <TouchableOpacity
        style={styles.startButton}
        onPress={startRecording}
      >
        <Text style={styles.startButtonText}>🎬 Start Recording</Text>
      </TouchableOpacity>

      <View style={styles.tipsBox}>
        <Text style={styles.tipsTitle}>Tips for best results:</Text>
        <Text style={styles.tipText}>• Position camera to show full body</Text>
        <Text style={styles.tipText}>• Ensure good lighting</Text>
        <Text style={styles.tipText}>• Keep camera stable</Text>
        <Text style={styles.tipText}>• Perform exercise slowly</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginTop: 60,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 30,
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 25,
    alignItems: "center",
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoIcon: {
    fontSize: 60,
    marginBottom: 15,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
  },
  infoText: {
    fontSize: 15,
    color: "#666",
    lineHeight: 24,
    textAlign: "center",
  },
  startButton: {
    backgroundColor: "#f44336",
    borderRadius: 15,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  startButtonText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  tipsBox: {
    backgroundColor: "#fff3cd",
    borderRadius: 10,
    padding: 20,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#856404",
    marginBottom: 10,
  },
  tipText: {
    fontSize: 14,
    color: "#856404",
    marginVertical: 3,
  },
});

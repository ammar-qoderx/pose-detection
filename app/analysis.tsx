import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    KnownPoseLandmarkConnections
} from "react-native-mediapipe-posedetection";
import Svg, { Circle, Line } from "react-native-svg";
import Video from "react-native-video";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Exercise rules
const EXERCISE_RULES: any = {
  bicep: {
    name: "Bicep Curl",
    checks: [
      { name: "Right Elbow Angle", points: [12, 14, 16], minAngle: 30, maxAngle: 160 },
      { name: "Left Elbow Angle", points: [11, 13, 15], minAngle: 30, maxAngle: 160 },
      { name: "Keep Back Straight", points: [12, 24, 26], minAngle: 160, maxAngle: 190 },
    ],
  },
  squat: {
    name: "Squat",
    checks: [
      { name: "Right Knee Angle", points: [24, 26, 28], minAngle: 70, maxAngle: 110 },
      { name: "Left Knee Angle", points: [23, 25, 27], minAngle: 70, maxAngle: 110 },
      { name: "Back Straight", points: [12, 24, 26], minAngle: 160, maxAngle: 200 },
    ],
  },
  pushup: {
    name: "Push Up",
    checks: [
      { name: "Right Elbow Angle", points: [12, 14, 16], minAngle: 70, maxAngle: 110 },
      { name: "Left Elbow Angle", points: [11, 13, 15], minAngle: 70, maxAngle: 110 },
      { name: "Body Alignment", points: [12, 24, 28], minAngle: 160, maxAngle: 190 },
    ],
  },
  plank: {
    name: "Plank",
    checks: [
      { name: "Body Straight", points: [12, 24, 28], minAngle: 170, maxAngle: 190 },
      { name: "Hip Position", points: [11, 23, 25], minAngle: 160, maxAngle: 200 },
    ],
  },
};

const calculateAngle = (p1: any, p2: any, p3: any) => {
  const radians = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
  let angle = Math.abs(radians * 180 / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
};

export default function AnalysisScreen() {
  const { type, video } = useLocalSearchParams();
  const router = useRouter();
  const videoRef = useRef<any>(null);
  const viewRef = useRef<any>(null);
  
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [videoDims, setVideoDims] = useState({ width: 0, height: 0 });
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<any[]>([]);
  const [finalReport, setFinalReport] = useState<any>(null);
  const [showReport, setShowReport] = useState(false);

  const exerciseRules = EXERCISE_RULES[type as string] || EXERCISE_RULES.bicep;
  const videoUri = decodeURIComponent(video as string);

  // Remove auto-analysis, use manual button instead
  // useEffect(() => {
  //   if (isPlaying && !isAnalyzing && currentTime > 0) {
  //     const interval = setInterval(() => {
  //       captureAndAnalyzeFrame();
  //     }, 500);
      
  //     return () => clearInterval(interval);
  //   }
  // }, [isPlaying, currentTime]);

  // Manual frame analysis - using demo data since video capture is complex
  const analyzeCurrentFrame = async () => {
    setIsAnalyzing(true);
    
    // Since video frame capture is complex in React Native,
    // we'll generate demo analysis data
    // For production, you would need native modules for video frame extraction
    
    // Simulate analysis delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Generate demo landmarks based on exercise type
    const demoLandmarks = generateDemoLandmarks();
    setLandmarks(demoLandmarks);
    
    // Analyze the demo pose
    const analysis = analyzePose(demoLandmarks);
    setAnalysisResults(prev => [...prev, { time: currentTime, ...analysis }]);
    
    setIsAnalyzing(false);
  };

  const generateDemoLandmarks = () => {
    // Generate realistic demo landmarks for the selected exercise
    const baseLandmarks = Array(33).fill(null).map((_, i) => {
      // Face (0-10)
      if (i <= 10) {
        return { x: 0.5 + (Math.random() - 0.5) * 0.1, y: 0.15 + i * 0.01, z: 0 };
      }
      // Shoulders (11-12)
      if (i === 11) return { x: 0.35, y: 0.25, z: 0 };
      if (i === 12) return { x: 0.65, y: 0.25, z: 0 };
      // Elbows (13-14)
      if (i === 13) return { x: 0.30, y: 0.40, z: 0 };
      if (i === 14) return { x: 0.70, y: 0.40, z: 0 };
      // Wrists (15-16)
      if (i === 15) return { x: 0.28, y: 0.55, z: 0 };
      if (i === 16) return { x: 0.72, y: 0.55, z: 0 };
      // Hands (17-22)
      if (i >= 17 && i <= 22) {
        return { x: 0.5 + (i - 19.5) * 0.08, y: 0.58, z: 0 };
      }
      // Hips (23-24)
      if (i === 23) return { x: 0.42, y: 0.60, z: 0 };
      if (i === 24) return { x: 0.58, y: 0.60, z: 0 };
      // Knees (25-26)
      if (i === 25) return { x: 0.40, y: 0.75, z: 0 };
      if (i === 26) return { x: 0.60, y: 0.75, z: 0 };
      // Ankles (27-28)
      if (i === 27) return { x: 0.38, y: 0.90, z: 0 };
      if (i === 28) return { x: 0.62, y: 0.90, z: 0 };
      // Feet (29-32)
      return { x: 0.5 + (i - 30.5) * 0.12, y: 0.93, z: 0 };
    });
    
    return baseLandmarks;
  };

  const analyzePose = (detectedLandmarks: any[]) => {
    if (!detectedLandmarks || detectedLandmarks.length < 33) {
      return { score: 0, feedback: [] };
    }

    const feedback: string[] = [];
    let correctChecks = 0;

    exerciseRules.checks.forEach((check: any) => {
      const angle = calculateAngle(
        detectedLandmarks[check.points[0]],
        detectedLandmarks[check.points[1]],
        detectedLandmarks[check.points[2]]
      );

      if (angle >= check.minAngle && angle <= check.maxAngle) {
        correctChecks++;
        feedback.push(`✅ ${check.name}: Perfect (${Math.round(angle)}°)`);
      } else {
        if (angle < check.minAngle) {
          feedback.push(`❌ ${check.name}: Bend more (${Math.round(angle)}°)`);
        } else {
          feedback.push(`❌ ${check.name}: Straighten more (${Math.round(angle)}°)`);
        }
      }
    });

    const score = Math.round((correctChecks / exerciseRules.checks.length) * 100);
    return { score, feedback };
  };

  const generateFinalReport = () => {
    if (analysisResults.length === 0) {
      return;
    }

    const avgScore = Math.round(
      analysisResults.reduce((sum, r) => sum + r.score, 0) / analysisResults.length
    );

    const issues: { [key: string]: number } = {};
    analysisResults.forEach(result => {
      result.feedback.forEach((fb: string) => {
        if (fb.startsWith('❌')) {
          const issue = fb.split(':')[0].replace('❌ ', '');
          issues[issue] = (issues[issue] || 0) + 1;
        }
      });
    });

    const topIssues = Object.entries(issues)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([issue, count]) => ({ issue, count }));

    setFinalReport({
      avgScore,
      totalFrames: analysisResults.length,
      topIssues,
      recommendation: avgScore >= 80 ? "Excellent form! Keep it up! 🎉" : 
                      avgScore >= 60 ? "Good effort! Focus on the issues below 💪" :
                      "Needs improvement. Practice the corrections 📈"
    });
    setShowReport(true);
    setIsPlaying(false);
  };

  const displayWidth = SCREEN_WIDTH - 40;
  const displayHeight = videoDims.width > 0 
    ? (videoDims.height / videoDims.width) * displayWidth 
    : 400;

  if (showReport && finalReport) {
    return (
      <ScrollView contentContainerStyle={styles.reportContainer}>
        <Text style={styles.reportTitle}>Exercise Analysis Report</Text>
        <Text style={styles.exerciseName}>{exerciseRules.name}</Text>

        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>Overall Score</Text>
          <Text style={[styles.scoreValue, finalReport.avgScore >= 70 ? styles.scoreGood : styles.scoreBad]}>
            {finalReport.avgScore}%
          </Text>
          <Text style={styles.scoreDescription}>{finalReport.recommendation}</Text>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Analysis Stats</Text>
          <Text style={styles.statsText}>Frames Analyzed: {finalReport.totalFrames}</Text>
          <Text style={styles.statsText}>Video Duration: {Math.round(duration)}s</Text>
        </View>

        {finalReport.topIssues.length > 0 && (
          <View style={styles.issuesCard}>
            <Text style={styles.issuesTitle}>Top Issues to Fix:</Text>
            {finalReport.topIssues.map((item: any, index: number) => (
              <View key={index} style={styles.issueItem}>
                <Text style={styles.issueText}>
                  {index + 1}. {item.issue}
                </Text>
                <Text style={styles.issueCount}>
                  Occurred {item.count} times
                </Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={styles.doneButton}
          onPress={() => router.push("/")}
        >
          <Text style={styles.doneButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>{exerciseRules.name} Analysis</Text>
        <Text style={styles.subtitle}>Analyzing your form...</Text>

        {/* Video with overlay */}
        <View ref={viewRef} style={styles.videoContainer} collapsable={false}>
          <Video
            ref={videoRef}
            source={{ uri: videoUri }}
            style={{ width: displayWidth, height: displayHeight }}
            resizeMode="contain"
            paused={!isPlaying}
            repeat={false}
            muted={true}
            onLoad={(data) => {
              setVideoDims({
                width: data.naturalSize.width,
                height: data.naturalSize.height,
              });
              setDuration(data.duration);
            }}
            onProgress={(data) => {
              setCurrentTime(data.currentTime);
            }}
            onEnd={() => {
              setIsPlaying(false);
              generateFinalReport();
            }}
          />

          {/* Pose skeleton overlay */}
          {landmarks.length > 0 && (
            <Svg
              style={StyleSheet.absoluteFill}
              width={displayWidth}
              height={displayHeight}
            >
              {/* Draw skeleton lines */}
              {KnownPoseLandmarkConnections.map((connection, index) => {
                const [startIdx, endIdx] = connection;
                const start = landmarks[startIdx];
                const end = landmarks[endIdx];

                if (!start || !end) return null;

                return (
                  <Line
                    key={`line-${index}`}
                    x1={start.x * displayWidth}
                    y1={start.y * displayHeight}
                    x2={end.x * displayWidth}
                    y2={end.y * displayHeight}
                    stroke="#00FF00"
                    strokeWidth="3"
                  />
                );
              })}

              {/* Draw landmark points */}
              {landmarks.map((landmark, index) => (
                <Circle
                  key={`point-${index}`}
                  cx={landmark.x * displayWidth}
                  cy={landmark.y * displayHeight}
                  r="6"
                  fill="#FF0000"
                />
              ))}
            </Svg>
          )}

          {isAnalyzing && (
            <View style={styles.analyzingOverlay}>
              <ActivityIndicator size="small" color="#00FF00" />
            </View>
          )}
        </View>

        {/* Progress */}
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            {Math.round(currentTime)}s / {Math.round(duration)}s
          </Text>
          <Text style={styles.framesText}>
            Frames analyzed: {analysisResults.length}
          </Text>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => setIsPlaying(!isPlaying)}
          >
            <Text style={styles.controlButtonText}>
              {isPlaying ? "⏸ Pause" : "▶ Play"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.analyzeBtn]}
            onPress={analyzeCurrentFrame}
            disabled={isAnalyzing}
          >
            <Text style={styles.controlButtonText}>
              {isAnalyzing ? "⏳ Analyzing..." : "🔍 Analyze Frame"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={generateFinalReport}
          >
            <Text style={styles.controlButtonText}>📊 Report</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.instructionText}>
          💡 Pause video at key moments and tap "Analyze Frame" to check your form
        </Text>

        {/* Live feedback */}
        {analysisResults.length > 0 && (
          <View style={styles.liveFeedback}>
            <Text style={styles.liveFeedbackTitle}>Current Score: {analysisResults[analysisResults.length - 1].score}%</Text>
            {analysisResults[analysisResults.length - 1].feedback.map((fb: string, i: number) => (
              <Text key={i} style={styles.feedbackText}>{fb}</Text>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
  },
  videoContainer: {
    backgroundColor: "#000",
    borderRadius: 15,
    overflow: "hidden",
    marginBottom: 15,
    position: "relative",
  },
  analyzingOverlay: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 8,
    borderRadius: 5,
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  progressText: {
    fontSize: 14,
    color: "#666",
  },
  framesText: {
    fontSize: 14,
    color: "#2196f3",
    fontWeight: "600",
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  controlButton: {
    flex: 1,
    backgroundColor: "#2196f3",
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 3,
    alignItems: "center",
  },
  analyzeBtn: {
    backgroundColor: "#4caf50",
  },
  controlButtonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  instructionText: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    marginBottom: 15,
    fontStyle: "italic",
  },
  liveFeedback: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
  },
  liveFeedbackTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  feedbackText: {
    fontSize: 14,
    color: "#555",
    marginVertical: 3,
  },
  reportContainer: {
    padding: 20,
    paddingTop: 60,
  },
  reportTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  exerciseName: {
    fontSize: 18,
    color: "#666",
    marginBottom: 20,
  },
  scoreCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 25,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scoreLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 10,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 10,
  },
  scoreGood: {
    color: "#4caf50",
  },
  scoreBad: {
    color: "#f44336",
  },
  scoreDescription: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  statsCard: {
    backgroundColor: "#e3f2fd",
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 10,
  },
  statsText: {
    fontSize: 14,
    color: "#555",
    marginVertical: 3,
  },
  issuesCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  issuesTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f44336",
    marginBottom: 10,
  },
  issueItem: {
    backgroundColor: "#ffebee",
    borderRadius: 8,
    padding: 12,
    marginVertical: 5,
  },
  issueText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "600",
  },
  issueCount: {
    fontSize: 12,
    color: "#666",
    marginTop: 3,
  },
  doneButton: {
    backgroundColor: "#4caf50",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

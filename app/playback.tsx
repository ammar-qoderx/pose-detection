import { AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";

const SCREEN_WIDTH = Dimensions.get('window').width;
const VIDEO_HEIGHT = 400;

const EXERCISE_NAMES: any = {
  bicep: "Bicep Curl",
  squat: "Squat",
  pushup: "Push Up",
  plank: "Plank",
  lunge: "Lunges",
  shoulder: "Shoulder Press",
  jumpingjack: "Jumping Jacks",
  situp: "Sit-ups",
};

// Pose landmark connections for skeleton
const POSE_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10], [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
  [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [27, 29], [27, 31],
  [29, 31], [24, 26], [26, 28], [28, 30], [28, 32], [30, 32]
];

export default function PlaybackScreen() {
  const { type, dataLength, duration, avgScore: scoreParam, issuesData, hasVideo } = useLocalSearchParams();
  const router = useRouter();
  const videoRef = useRef<Video>(null);
  
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedData, setRecordedData] = useState<any[]>([]);
  const [exerciseRules, setExerciseRules] = useState<any>(null);
  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [videoPosition, setVideoPosition] = useState(0);
  const [uploadData, setUploadData] = useState<any>(null);

  const totalFrames = parseInt(dataLength as string) || 0;
  const recordingDuration = parseInt(duration as string) || 0;
  const avgScore = parseInt(scoreParam as string) || 0;

  // Load recorded data from global variable
  useEffect(() => {
    const data = (global as any).recordedExerciseData;
    console.log('🔍 Loading recorded data:', data ? 'Found' : 'Not found');
    if (data && data.frames) {
      setRecordedData(data.frames);
      setExerciseRules(data.exerciseRules);
      console.log('📊 Loaded', data.frames.length, 'frames');
      if (data.videoPath) {
        console.log('✅ Video path found:', data.videoPath);
        setVideoPath(data.videoPath);
      } else {
        console.log('⚠️ No video path in data');
      }
      if (data.uploadData) {
        setUploadData(data.uploadData);
      }
    } else {
      console.log('❌ No recorded data found');
    }
  }, []);

  // Function to prepare data for upload
  const prepareForUpload = () => {
    if (!videoPath || !uploadData) {
      Alert.alert(
        "No Data Available",
        "Video or skeleton data is not available for upload.",
        [{ text: "OK" }]
      );
      return;
    }

    const jsonData = JSON.stringify(uploadData, null, 2);
    
    Alert.alert(
      "Ready for Upload 📤",
      `✅ Video: ${videoPath.split('/').pop()}\n✅ Frames: ${uploadData.skeletonData.length}\n\nUpload to server → FFmpeg merges skeleton → Store in database`,
      [
        { text: "Show Data", onPress: () => {
          console.log('📹 Video:', videoPath);
          console.log('📊 Data:', jsonData);
        }},
        { text: "OK" }
      ]
    );
  };

  // Sync video playback with frame data
  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded && recordedData.length > 0) {
      const currentTimeMs = status.positionMillis || 0;
      const totalDurationMs = recordingDuration * 1000;
      const frameIndex = Math.floor((currentTimeMs / totalDurationMs) * recordedData.length);
      setCurrentFrame(Math.min(frameIndex, recordedData.length - 1));
      setVideoPosition(currentTimeMs);
    }
  };

  // Control video playback
  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.playAsync();
      } else {
        videoRef.current.pauseAsync();
      }
    }
  }, [isPlaying]);

  // Parse issues data from params
  let topIssues: any[] = [];
  try {
    if (issuesData && typeof issuesData === 'string') {
      topIssues = JSON.parse(issuesData);
    }
  } catch (e) {
    console.error('Failed to parse issues data:', e);
  }

  const getRecommendation = (score: number) => {
    if (score >= 80) return { text: "Excellent form! Keep it up! 🎉", color: "#4caf50" };
    if (score >= 60) return { text: "Good effort! Focus on the issues below 💪", color: "#ff9800" };
    return { text: "Needs improvement. Practice the corrections 📈", color: "#f44336" };
  };

  const recommendation = getRecommendation(avgScore);
  
  const currentFrameData = recordedData[currentFrame];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Exercise Analysis Report</Text>
      <Text style={styles.exerciseName}>{EXERCISE_NAMES[type as string]}</Text>

      {/* Video Playback Section */}
      {recordedData.length > 0 ? (
        <View style={styles.videoCard}>
          <Text style={styles.videoTitle}>
            {videoPath ? '📹 Recorded Video with Skeleton' : '📹 Skeleton Replay'}
          </Text>
          <Text style={styles.videoSubtitle}>
            {videoPath ? 'Watch your actual video with pose overlay' : 'Watch your skeleton movement frame-by-frame'}
          </Text>
          
          {/* Video playback area with skeleton */}
          <View style={styles.videoContainer}>
            {/* Actual video */}
            {videoPath ? (
              <>
                <Video
                  ref={videoRef}
                  source={{ uri: `file://${videoPath}` }}
                  style={StyleSheet.absoluteFill}
                  resizeMode={ResizeMode.CONTAIN}
                  shouldPlay={false}
                  isLooping={false}
                  onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
                />
                {/* Video indicator */}
                <View style={styles.videoIndicator}>
                  <Text style={styles.videoIndicatorText}>🎥 Video Mode</Text>
                </View>
              </>
            ) : (
              <View style={styles.videoBackground}>
                <Text style={styles.videoPlaceholder}>
                  📹 Skeleton Only Mode
                </Text>
                <Text style={styles.videoPlaceholderSub}>
                  (Video recording will be available in next session)
                </Text>
              </View>
            )}
            
            {/* Skeleton overlay - drawn on top of video */}
            {currentFrameData && currentFrameData.landmarks && (
              <Svg 
                style={[StyleSheet.absoluteFill, { position: 'absolute', top: 0, left: 0, zIndex: 10 }]}
                width={SCREEN_WIDTH - 40}
                height={VIDEO_HEIGHT}
                viewBox={`0 0 ${SCREEN_WIDTH - 40} ${VIDEO_HEIGHT}`}
                pointerEvents="none"
              >
                {/* Draw skeleton lines */}
                {POSE_CONNECTIONS.map((connection, index) => {
                  const [startIdx, endIdx] = connection;
                  const start = currentFrameData.landmarks[startIdx];
                  const end = currentFrameData.landmarks[endIdx];

                  if (!start || !end || start.visibility < 0.5 || end.visibility < 0.5) return null;

                  return (
                    <Line
                      key={`line-${index}`}
                      x1={start.x * (SCREEN_WIDTH - 40)}
                      y1={start.y * VIDEO_HEIGHT}
                      x2={end.x * (SCREEN_WIDTH - 40)}
                      y2={end.y * VIDEO_HEIGHT}
                      stroke="#00FF00"
                      strokeWidth="5"
                      opacity={0.9}
                    />
                  );
                })}

                {/* Draw landmark points */}
                {currentFrameData.landmarks.map((landmark: any, index: number) => {
                  if (landmark.visibility < 0.5) return null;
                  
                  return (
                    <Circle
                      key={`point-${index}`}
                      cx={landmark.x * (SCREEN_WIDTH - 40)}
                      cy={landmark.y * VIDEO_HEIGHT}
                      r="7"
                      fill="#FF0000"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      opacity={0.9}
                    />
                  );
                })}
              </Svg>
            )}
            
            {/* Frame info overlay */}
            {currentFrameData && (
              <View style={styles.frameInfo}>
                <Text style={styles.frameText}>
                  Frame: {currentFrame + 1}/{recordedData.length}
                </Text>
                <Text style={styles.frameScore}>
                  Score: {currentFrameData.score}%
                </Text>
                <Text style={styles.frameTime}>
                  {((currentFrame / recordedData.length) * recordingDuration).toFixed(1)}s
                </Text>
              </View>
            )}
          </View>
          
          {/* Playback controls */}
          <View style={styles.playbackControls}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={async () => {
                const newFrame = Math.max(0, currentFrame - 10);
                setCurrentFrame(newFrame);
                if (videoRef.current && recordedData.length > 0) {
                  const newTime = (newFrame / recordedData.length) * recordingDuration * 1000;
                  await videoRef.current.setPositionAsync(newTime);
                }
              }}
              disabled={currentFrame === 0}
            >
              <Text style={styles.controlButtonText}>⏮️ -10</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.controlButton, styles.playButton]}
              onPress={() => setIsPlaying(!isPlaying)}
            >
              <Text style={styles.controlButtonText}>
                {isPlaying ? '⏸️ Pause' : '▶️ Play'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.controlButton}
              onPress={async () => {
                const newFrame = Math.min(recordedData.length - 1, currentFrame + 10);
                setCurrentFrame(newFrame);
                if (videoRef.current && recordedData.length > 0) {
                  const newTime = (newFrame / recordedData.length) * recordingDuration * 1000;
                  await videoRef.current.setPositionAsync(newTime);
                }
              }}
              disabled={currentFrame === recordedData.length - 1}
            >
              <Text style={styles.controlButtonText}>+10 ⏭️</Text>
            </TouchableOpacity>
          </View>
          
          {/* Progress bar */}
          <View style={styles.progressBarContainer}>
            <View 
              style={[
                styles.progressBar, 
                { width: `${((currentFrame + 1) / recordedData.length) * 100}%` }
              ]} 
            />
          </View>
          
          {/* Live feedback from current frame */}
          {currentFrameData && currentFrameData.feedback && currentFrameData.feedback.length > 0 && (
            <View style={styles.liveFeedback}>
              <Text style={styles.liveFeedbackTitle}>📊 Frame Feedback:</Text>
              {currentFrameData.feedback.slice(0, 3).map((fb: string, i: number) => (
                <Text key={i} style={styles.liveFeedbackText}>{fb}</Text>
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.noVideoCard}>
          <Text style={styles.noVideoText}>📹 No video data available</Text>
          <Text style={styles.noVideoSubtext}>
            Video replay will be available in future recordings
          </Text>
        </View>
      )}

      {/* Overall Score Card */}
      <View style={styles.scoreCard}>
        <Text style={styles.scoreLabel}>Overall Performance</Text>
        <Text style={[styles.scoreValue, { color: recommendation.color }]}>
          {avgScore}%
        </Text>
        <Text style={[styles.recommendation, { color: recommendation.color }]}>
          {recommendation.text}
        </Text>
      </View>

      {/* Stats Card */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>📊 Session Stats</Text>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Duration:</Text>
          <Text style={styles.statValue}>{recordingDuration}s</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Frames Analyzed:</Text>
          <Text style={styles.statValue}>{totalFrames}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Analysis Rate:</Text>
          <Text style={styles.statValue}>{Math.round(totalFrames / recordingDuration)} fps</Text>
        </View>
      </View>

      {/* Top Issues Card */}
      {topIssues.length > 0 ? (
        <View style={styles.issuesCard}>
          <Text style={styles.issuesTitle}>⚠️ Areas for Improvement</Text>
          {topIssues.map((item, index) => (
            <View key={index} style={styles.issueItem}>
              <View style={styles.issueHeader}>
                <Text style={styles.issueRank}>#{index + 1}</Text>
                <Text style={styles.issueName}>{item.issue}</Text>
              </View>
              <Text style={styles.issueCount}>
                Occurred {item.count} times ({Math.round((item.count / totalFrames) * 100)}% of recording)
              </Text>
              <View style={styles.suggestionBox}>
                <Text style={styles.suggestionIcon}>💡</Text>
                <Text style={styles.suggestionText}>{item.suggestion}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.perfectCard}>
          <Text style={styles.perfectTitle}>🎉 Perfect Form!</Text>
          <Text style={styles.perfectText}>
            Amazing! You maintained excellent form throughout the entire exercise. Keep up the great work!
          </Text>
        </View>
      )}

      {/* Tips Card */}
      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>🎯 Next Steps</Text>
        <Text style={styles.tipText}>
          • Focus on the top 3 issues identified above
        </Text>
        <Text style={styles.tipText}>
          • Practice slowly to build muscle memory
        </Text>
        <Text style={styles.tipText}>
          • Record again to track improvement
        </Text>
        <Text style={styles.tipText}>
          • Aim for 85%+ score for perfect form
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.tryAgainButton}
          onPress={() => router.back()}
        >
          <Text style={styles.tryAgainButtonText}>🔄 Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.push("/")}
        >
          <Text style={styles.homeButtonText}>🏠 Home</Text>
        </TouchableOpacity>
      </View>

      {/* Upload Button */}
      {videoPath && uploadData && (
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={prepareForUpload}
        >
          <Text style={styles.uploadButtonText}>📤 Prepare for Upload</Text>
          <Text style={styles.uploadButtonSubtext}>
            Video + Skeleton data ready for database
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  exerciseName: {
    fontSize: 18,
    color: "#666",
    marginBottom: 25,
  },
  videoCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  videoTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  videoSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
  },
  videoContainer: {
    width: SCREEN_WIDTH - 40,
    height: VIDEO_HEIGHT,
    backgroundColor: "#000",
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    marginBottom: 15,
  },
  videoBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  videoPlaceholder: {
    color: "#666",
    fontSize: 16,
    textAlign: "center",
  },
  videoPlaceholderSub: {
    color: "#999",
    fontSize: 12,
    marginTop: 8,
    textAlign: "center",
  },
  videoIndicator: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(0, 255, 0, 0.8)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    zIndex: 5,
  },
  videoIndicatorText: {
    color: "#000",
    fontSize: 12,
    fontWeight: "bold",
  },
  frameInfo: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 10,
    borderRadius: 8,
  },
  frameText: {
    color: "#fff",
    fontSize: 12,
    marginBottom: 4,
  },
  frameScore: {
    color: "#00FF00",
    fontSize: 14,
    fontWeight: "bold",
  },
  frameTime: {
    color: "#FFD700",
    fontSize: 12,
    marginTop: 4,
  },
  playbackControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  controlButton: {
    backgroundColor: "#2196f3",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 5,
    alignItems: "center",
  },
  playButton: {
    backgroundColor: "#4caf50",
  },
  controlButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: "#e0e0e0",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#4caf50",
  },
  liveFeedback: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    marginTop: 15,
  },
  liveFeedbackTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 6,
  },
  liveFeedbackText: {
    fontSize: 12,
    color: "#555",
    marginVertical: 2,
  },
  noVideoCard: {
    backgroundColor: "#fff3cd",
    borderRadius: 15,
    padding: 30,
    marginBottom: 20,
    alignItems: "center",
  },
  noVideoText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#856404",
    marginBottom: 10,
  },
  noVideoSubtext: {
    fontSize: 14,
    color: "#856404",
    textAlign: "center",
  },
  scoreCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 30,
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
    fontSize: 56,
    fontWeight: "bold",
    marginBottom: 10,
  },
  recommendation: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  statsCard: {
    backgroundColor: "#e3f2fd",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 15,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 5,
  },
  statLabel: {
    fontSize: 15,
    color: "#555",
  },
  statValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1976d2",
  },
  issuesCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  perfectCard: {
    backgroundColor: "#e8f5e9",
    borderRadius: 15,
    padding: 30,
    marginBottom: 20,
    alignItems: "center",
  },
  perfectTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2e7d32",
    marginBottom: 15,
  },
  perfectText: {
    fontSize: 16,
    color: "#2e7d32",
    textAlign: "center",
    lineHeight: 24,
  },
  issuesTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#f44336",
    marginBottom: 15,
  },
  issueItem: {
    backgroundColor: "#ffebee",
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  issueHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  issueRank: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#f44336",
    marginRight: 10,
  },
  issueName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  issueCount: {
    fontSize: 13,
    color: "#666",
    marginBottom: 10,
  },
  suggestionBox: {
    flexDirection: "row",
    backgroundColor: "#fff3cd",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
  },
  suggestionIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  suggestionText: {
    fontSize: 13,
    color: "#856404",
    flex: 1,
  },
  tipsCard: {
    backgroundColor: "#e8f5e9",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2e7d32",
    marginBottom: 12,
  },
  tipText: {
    fontSize: 14,
    color: "#2e7d32",
    marginVertical: 4,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  tryAgainButton: {
    flex: 1,
    backgroundColor: "#ff9800",
    borderRadius: 12,
    padding: 16,
    marginRight: 10,
    alignItems: "center",
  },
  tryAgainButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  homeButton: {
    flex: 1,
    backgroundColor: "#4caf50",
    borderRadius: 12,
    padding: 16,
    marginLeft: 10,
    alignItems: "center",
  },
  homeButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  uploadButton: {
    backgroundColor: "#9c27b0",
    borderRadius: 12,
    padding: 18,
    alignItems: "center",
    marginBottom: 30,
  },
  uploadButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  uploadButtonSubtext: {
    color: "#f3e5f5",
    fontSize: 12,
  },
});

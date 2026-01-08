import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { Camera, useCameraDevice } from "react-native-vision-camera";

import {
  Delegate,
  KnownPoseLandmarkConnections,
  RunningMode,
  usePoseDetection,
} from "react-native-mediapipe-posedetection";


const TARGET_POSE = {
  0: { x: 0.5, y: 0.30 },   // Nose
  1: { x: 0.495, y: 0.29 }, 2: { x: 0.49, y: 0.29 }, 3: { x: 0.485, y: 0.29 },
  4: { x: 0.505, y: 0.29 }, 5: { x: 0.51, y: 0.29 }, 6: { x: 0.515, y: 0.29 },
  7: { x: 0.48, y: 0.30 }, 8: { x: 0.52, y: 0.30 },
  9: { x: 0.495, y: 0.32 }, 10: { x: 0.505, y: 0.32 },
  11: { x: 0.44, y: 0.38 }, 12: { x: 0.56, y: 0.38 }, // Shoulders
  13: { x: 0.40, y: 0.45 }, 14: { x: 0.60, y: 0.45 }, // Elbows
  15: { x: 0.37, y: 0.52 }, 16: { x: 0.63, y: 0.52 }, // Wrists
  17: { x: 0.36, y: 0.54 }, 18: { x: 0.64, y: 0.54 }, // Pinky
  19: { x: 0.35, y: 0.535 }, 20: { x: 0.65, y: 0.535 }, // Index
  21: { x: 0.37, y: 0.53 }, 22: { x: 0.63, y: 0.53 }, // Thumb
  23: { x: 0.46, y: 0.56 }, 24: { x: 0.54, y: 0.56 }, // Hips
  25: { x: 0.45, y: 0.65 }, 26: { x: 0.55, y: 0.65 }, // Knees
  27: { x: 0.44, y: 0.74 }, 28: { x: 0.56, y: 0.74 }, // Ankles
  29: { x: 0.43, y: 0.755 }, 30: { x: 0.57, y: 0.755 }, // Heels
  31: { x: 0.44, y: 0.76 }, 32: { x: 0.56, y: 0.76 }, // Foot index
};

// Calculate angle between three points
const calculateAngle = (p1: any, p2: any, p3: any) => {
  const radians = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
  let angle = Math.abs(radians * 180 / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
};

// Check if specific body part angle matches
const checkBodyPartMatch = (detected: any[], target: any, indices: number[]) => {
  if (!detected || detected.length < 33) return false;
  
  const angleThreshold = 25; // 25 degrees tolerance
  
  const detectedAngle = calculateAngle(
    detected[indices[0]],
    detected[indices[1]],
    detected[indices[2]]
  );
  
  const targetAngle = calculateAngle(
    target[indices[0]],
    target[indices[1]],
    target[indices[2]]
  );

  return Math.abs(detectedAngle - targetAngle) < angleThreshold;
};

// Get color for specific connection based on angle match
const getConnectionColor = (detected: any[], target: any, startIdx: number, endIdx: number) => {
  // Define body part groups with their angle check points
  const bodyParts: { [key: string]: number[] } = {
    leftArm: [11, 13, 15],      // shoulder-elbow-wrist
    rightArm: [12, 14, 16],     // shoulder-elbow-wrist
    leftLeg: [23, 25, 27],      // hip-knee-ankle
    rightLeg: [24, 26, 28],     // hip-knee-ankle
    face: [7, 0, 8],            // left ear-nose-right ear
    shoulders: [11, 0, 12],     // left shoulder-nose-right shoulder
  };

  // Check which body part this connection belongs to
  let matchedColor = "#FF0000"; // default red

  // Left arm connections
  if ([11, 13, 15].includes(startIdx) && [11, 13, 15].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.leftArm)) {
      matchedColor = "#00FF00";
    }
  }
  // Right arm connections
  else if ([12, 14, 16].includes(startIdx) && [12, 14, 16].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.rightArm)) {
      matchedColor = "#00FF00";
    }
  }
  // Left leg connections
  else if ([23, 25, 27].includes(startIdx) && [23, 25, 27].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.leftLeg)) {
      matchedColor = "#00FF00";
    }
  }
  // Right leg connections
  else if ([24, 26, 28].includes(startIdx) && [24, 26, 28].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.rightLeg)) {
      matchedColor = "#00FF00";
    }
  }
  // Face connections
  else if ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(startIdx) && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.face)) {
      matchedColor = "#00FF00";
    }
  }
  // Shoulder/torso connections
  else if ([11, 12, 23, 24].includes(startIdx) && [11, 12, 23, 24].includes(endIdx)) {
    if (checkBodyPartMatch(detected, target, bodyParts.shoulders)) {
      matchedColor = "#00FF00";
    }
  }

  return matchedColor;
};

// Calculate overall match percentage
const calculatePoseMatch = (detected: any[], target: any) => {
  if (!detected || detected.length < 33) return { matches: 0, total: 0 };

  let matches = 0;
  const checks = [
    [11, 13, 15], // Left arm
    [12, 14, 16], // Right arm
    [23, 25, 27], // Left leg
    [24, 26, 28], // Right leg
    [7, 0, 8],    // Face
    [11, 0, 12],  // Shoulders
  ];

  checks.forEach(indices => {
    if (checkBodyPartMatch(detected, target, indices)) {
      matches++;
    }
  });

  return { matches, total: checks.length };
};

export default function VideoScreen() {
  const device = useCameraDevice("front"); // Try front camera
  const [hasPermission, setHasPermission] = useState(false);
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [cameraDims, setCameraDims] = useState({ width: 0, height: 0 });

  useEffect(() => {
    (async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === "granted");
    })();
  }, []);

  const poseDetection = usePoseDetection(
    {
      onResults: (result) => {
        if (
          result.results &&
          result.results.length > 0 &&
          result.results[0].landmarks &&
          result.results[0].landmarks.length > 0
        ) {
          // Rotate 270 degrees (or -90 degrees)
          const rotatedLandmarks = result.results[0].landmarks[0].map((landmark: any) => ({
            x: landmark.y,
            y: 1 - landmark.x,
            z: landmark.z,
            visibility: landmark.visibility,
            presence: landmark.presence,
          }));
          setLandmarks(rotatedLandmarks);
        } else {
          setLandmarks([]);
        }
      },
      onError: (error) => {
        console.error("Pose error:", error);
      },
    },
    RunningMode.LIVE_STREAM,
    "pose_landmarker_lite.task",
    {
      delegate: Delegate.GPU,
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }
  );

  if (!device || !hasPermission) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#00FF00" />
        <Text style={styles.loadingText}>Loading camera...</Text>
      </View>
    );
  }

  // Calculate match
  const { matches, total } = calculatePoseMatch(landmarks, TARGET_POSE);
  const matchPercentage = Math.round((matches / total) * 100);
  const isPoseMatched = matchPercentage >= 70; // 70% angles matched = green

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        pixelFormat="rgb"
        frameProcessor={poseDetection.frameProcessor}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setCameraDims({ width, height });
          poseDetection.cameraViewLayoutChangeHandler(event);
        }}
      />

      {cameraDims.width > 0 && (
        <Svg style={StyleSheet.absoluteFill}>
          {/* Draw reference skeleton (gray/white) */}
          {KnownPoseLandmarkConnections.map((connection, index) => {
            const [startIdx, endIdx] = connection;
            const start = TARGET_POSE[startIdx as keyof typeof TARGET_POSE];
            const end = TARGET_POSE[endIdx as keyof typeof TARGET_POSE];

            if (!start || !end) return null;

            return (
              <Line
                key={`ref-line-${index}`}
                x1={start.x * cameraDims.width}
                y1={start.y * cameraDims.height}
                x2={end.x * cameraDims.width}
                y2={end.y * cameraDims.height}
                stroke="#FFFFFF"
                strokeWidth="3"
                opacity={0.5}
                strokeDasharray="5,5"
              />
            );
          })}

          {/* Draw reference points (white dots) */}
          {Object.entries(TARGET_POSE).map(([index, point]) => (
            <Circle
              key={`ref-point-${index}`}
              cx={point.x * cameraDims.width}
              cy={point.y * cameraDims.height}
              r="6"
              fill="#FFFFFF"
              opacity={0.5}
            />
          ))}

          {/* Draw detected skeleton - Each part colored individually */}
          {landmarks.length > 0 && (
            <>
              {/* Draw skeleton lines with individual colors */}
              {KnownPoseLandmarkConnections.map((connection, index) => {
                const [startIdx, endIdx] = connection;
                const start = landmarks[startIdx];
                const end = landmarks[endIdx];

                if (!start || !end) return null;

                // Get color based on this specific connection's angle match
                const lineColor = getConnectionColor(landmarks, TARGET_POSE, startIdx, endIdx);

                return (
                  <Line
                    key={`detected-line-${index}`}
                    x1={start.x * cameraDims.width}
                    y1={start.y * cameraDims.height}
                    x2={end.x * cameraDims.width}
                    y2={end.y * cameraDims.height}
                    stroke={lineColor}
                    strokeWidth="4"
                  />
                );
              })}

              {/* Draw detected points with individual colors */}
              {landmarks.map((landmark, index) => {
 
                let pointColor = "#FF0000"; // default red
                
                // Check if this point's body part is matched
                if ([11, 13, 15].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [11, 13, 15])) {
                  pointColor = "#00FF00"; // Left arm green
                } else if ([12, 14, 16].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [12, 14, 16])) {
                  pointColor = "#00FF00"; // Right arm green
                } else if ([23, 25, 27].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [23, 25, 27])) {
                  pointColor = "#00FF00"; // Left leg green
                } else if ([24, 26, 28].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [24, 26, 28])) {
                  pointColor = "#00FF00"; // Right leg green
                } else if ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [7, 0, 8])) {
                  pointColor = "#00FF00"; // Face green
                } else if ([11, 12, 23, 24].includes(index) && checkBodyPartMatch(landmarks, TARGET_POSE, [11, 0, 12])) {
                  pointColor = "#00FF00"; // Torso green
                }

                return (
                  <Circle
                    key={`detected-point-${index}`}
                    cx={landmark.x * cameraDims.width}
                    cy={landmark.y * cameraDims.height}
                    r="8"
                    fill={pointColor}
                    stroke={pointColor}
                    strokeWidth="2"
                  />
                );
              })}
            </>
          )}
        </Svg>
      )}

      {/* Status indicator */}
      <View style={styles.statusBar}>
        <Text style={[styles.statusText, isPoseMatched && styles.matchedText]}>
          {landmarks.length > 0 
            ? isPoseMatched
              ? `✅ POSE MATCHED! ${matchPercentage}%`
              : `${matchPercentage}% - Keep aligning...`
            : "⏳ Detecting..."}
        </Text>
      </View>

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>🎯 Match each body part angle</Text>
        <Text style={styles.instructionText}>⚪ White = Reference pose</Text>
        <Text style={styles.instructionText}>🔴 Red = Angle doesn't match</Text>
        <Text style={styles.instructionText}>🟢 Green = Angle matched!</Text>
        <Text style={styles.instructionText}>Each part turns green individually</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
  },
  loadingText: {
    color: "#fff",
    marginTop: 10,
    fontSize: 16,
  },
  statusBar: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  statusText: {
    backgroundColor: "rgba(255, 0, 0, 0.8)",
    color: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    fontSize: 20,
    fontWeight: "bold",
  },
  matchedText: {
    backgroundColor: "rgba(0, 255, 0, 0.8)",
  },
  instructions: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 15,
    borderRadius: 10,
  },
  instructionText: {
    color: "#fff",
    fontSize: 14,
    marginVertical: 2,
  },
});

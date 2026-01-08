import React, { useCallback, useState } from "react";
import { Button, Dimensions, Image, StyleSheet, Text, View } from "react-native";
import { launchImageLibrary } from "react-native-image-picker";
import Svg, { Circle, Line } from "react-native-svg";

import {
  Delegate,
  KnownPoseLandmarkConnections,
  PoseDetectionOnImage
} from "react-native-mediapipe-posedetection";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function HomeScreen() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 });
  const [landmarks, setLandmarks] = useState<any[]>([]);

  const pickImageAndDetect = useCallback(async () => {
    const res = await launchImageLibrary({ mediaType: "photo" });

    if (res.didCancel || !res.assets?.[0]) return;

    const img = res.assets[0];

    if (!img.uri) {
      console.log("❌ No image URI");
      return;
    }

    // Display the image
    setImageUri(img.uri);
    setImageDims({ width: img.width || 0, height: img.height || 0 });
    setLandmarks([]);

    try {
      const result = await PoseDetectionOnImage(
        img.uri,
        "pose_landmarker_lite.task",
        {
          delegate: Delegate.GPU,
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
        }
      );

      if (!result.results || result.results.length === 0 || !result.results[0].landmarks || result.results[0].landmarks.length === 0) {
        console.log("❌ No pose detected");
        return;
      }

      console.log(
        "✅ Pose detected:",
        result.results[0].landmarks[0].length,
         JSON.stringify(result.results[0],null,2) ,  result.results[0].landmarks[0],
        "landmarks"
      );
      console.log("Inference time:", result.inferenceTime, "ms");

      // Save landmarks for drawing
      setLandmarks(result.results[0].landmarks[0]);
    } catch (error) {
      console.error("Pose detection error:", error);
    }
  }, []);

  // Calculate display dimensions
  const displayWidth = SCREEN_WIDTH - 40;
  const displayHeight = imageDims.width > 0 
    ? (imageDims.height / imageDims.width) * displayWidth 
    : 300;

  return (
    <View style={styles.container}>
      <Button title="Pick Image & Detect Pose" onPress={pickImageAndDetect} />
      
      {imageUri && (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUri }}
            style={{ width: displayWidth, height: displayHeight }}
            resizeMode="contain"
          />
          
          {landmarks.length > 0 && (
            <Svg
              style={StyleSheet.absoluteFill}
              width={displayWidth}
              height={displayHeight}
            >
              {/* Draw skeleton connections */}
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
                    strokeWidth="2"
                  />
                );
              })}
              
              {/* Draw landmark points */}
              {landmarks.map((landmark, index) => (
                <Circle
                  key={`point-${index}`}
                  cx={landmark.x * displayWidth}
                  cy={landmark.y * displayHeight}
                  r="4"
                  fill="#FF0000"
                />
              ))}
            </Svg>
          )}
        </View>
      )}
      
      <Text style={styles.hint}>
        {imageUri 
          ? landmarks.length > 0 
            ? "✅ Pose detected with skeleton overlay" 
            : "Processing..."
          : "Pick an image to detect pose"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  imageContainer: {
    marginTop: 20,
    position: "relative",
  },
  hint: {
    marginTop: 10,
    textAlign: "center",
    color: "#666",
  },
});

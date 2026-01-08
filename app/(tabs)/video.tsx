import React, { useCallback, useState } from "react";
import { Alert, Button, Dimensions, ScrollView, StyleSheet, Text, View } from "react-native";
import { launchImageLibrary } from "react-native-image-picker";
import Video from "react-native-video";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function VideoUploadScreen() {
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [videoDims, setVideoDims] = useState({ width: 0, height: 0 });

  const pickVideo = useCallback(async () => {
    const res = await launchImageLibrary({ 
      mediaType: "video",
      videoQuality: "medium"
    });

    if (res.didCancel || !res.assets?.[0]) return;

    const video = res.assets[0];

    if (!video.uri) {
      console.log("❌ No video URI");
      return;
    }

    setVideoUri(video.uri);
    setVideoDims({ width: video.width || 0, height: video.height || 0 });

    console.log("✅ Video loaded:", video.uri);
    Alert.alert(
      "Video Loaded",
      "Video pose detection requires frame-by-frame processing. For real-time face tracking, use the 'Explore' tab with live camera.",
      [{ text: "OK" }]
    );
  }, []);

  const displayWidth = SCREEN_WIDTH - 40;
  const displayHeight = videoDims.width > 0 
    ? (videoDims.height / videoDims.width) * displayWidth 
    : 300;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Video Player</Text>
      
      <View style={styles.buttonContainer}>
        <Button title="Pick Video from Gallery" onPress={pickVideo} />
      </View>

      <Text style={styles.orText}>OR</Text>

      <Text style={styles.infoText}>
        For real-time face tracking, use the "Explore" tab with live camera
      </Text>
      
      {videoUri && (
        <View style={styles.videoContainer}>
          <Video
            source={{ uri: videoUri }}
            style={{ width: displayWidth, height: displayHeight }}
            resizeMode="contain"
            paused={false}
            repeat={true}
            muted={true}
            controls={true}
          />
        </View>
      )}
      
      <Text style={styles.hint}>
        {videoUri 
          ? "Video loaded" 
          : "Pick a video to play"}
      </Text>

      <View style={styles.noteContainer}>
        <Text style={styles.noteTitle}>💡 How to use:</Text>
        <Text style={styles.note}>• Home tab: Face detection on photos</Text>
        <Text style={styles.note}>• Explore tab: Real-time face tracking</Text>
        <Text style={styles.note}>• Video tab: Play recorded videos</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  buttonContainer: {
    marginVertical: 10,
    width: "100%",
  },
  orText: {
    fontSize: 16,
    color: "#999",
    marginVertical: 10,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginVertical: 10,
    paddingHorizontal: 20,
  },
  videoContainer: {
    marginTop: 20,
    position: "relative",
    borderRadius: 10,
    overflow: "hidden",
  },
  hint: {
    marginTop: 10,
    textAlign: "center",
    color: "#666",
    fontSize: 16,
  },
  noteContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: "#f0f0f0",
    borderRadius: 10,
    width: "100%",
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  note: {
    fontSize: 14,
    color: "#666",
    marginVertical: 3,
  },
});

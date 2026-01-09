import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  Delegate,
  KnownPoseLandmarkConnections,
  RunningMode,
  usePoseDetection,
} from "react-native-mediapipe-posedetection";
import Svg, { Circle, Line } from "react-native-svg";
import { Camera, useCameraDevice } from "react-native-vision-camera";

const EXERCISE_RULES: any = {
  bicep: {
    name: "Bicep Curl",
    repType: "contract-extend", // bent → straight → bent
    requireAllChecks: false, // Allow single-arm bicep curls
    noExerciseWarning: "⚠️ You are not doing bicep curls!\n\nPlease:\n• Stand in front of camera\n• Show your full upper body\n• Bend your arms up and down\n• Keep your back straight",
    checks: [
      { name: "Right Elbow Angle", points: [12, 14, 16], minAngle: 30, maxAngle: 160, required: false },
      { name: "Left Elbow Angle", points: [11, 13, 15], minAngle: 30, maxAngle: 160, required: false },
      { name: "Keep Back Straight", points: [12, 24, 26], minAngle: 160, maxAngle: 190, required: true }, // Must be straight!
    ],
  },
  squat: {
    name: "Squat",
    repType: "contract-extend", // down → up → down
    noExerciseWarning: "⚠️ You are not doing squats!\n\nPlease:\n• Stand in front of camera\n• Show your full body (head to feet)\n• Bend your knees and go down\n• Keep your back straight",
    checks: [
      { name: "Right Knee Angle", points: [24, 26, 28], minAngle: 70, maxAngle: 110 },
      { name: "Left Knee Angle", points: [23, 25, 27], minAngle: 70, maxAngle: 110 },
      { name: "Back Straight", points: [12, 24, 26], minAngle: 160, maxAngle: 200 },
    ],
  },
  pushup: {
    name: "Push Up",
    repType: "contract-extend", // down → up → down
    noExerciseWarning: "⚠️ You are not doing push ups!\n\nPlease:\n• Position camera to see your side view\n• Show your full body\n• Lower your body by bending elbows\n• Keep body straight",
    checks: [
      { name: "Right Elbow Angle", points: [12, 14, 16], minAngle: 70, maxAngle: 160 }, // Extended range
      { name: "Left Elbow Angle", points: [11, 13, 15], minAngle: 70, maxAngle: 160 },
      { name: "Body Alignment", points: [12, 24, 28], minAngle: 160, maxAngle: 190 },
    ],
  },
  plank: {
    name: "Plank",
    repType: "hold", // Static hold - no reps
    noExerciseWarning: "⚠️ You are not holding plank position!\n\nPlease:\n• Position camera to see your side view\n• Show your full body\n• Hold the plank position\n• Keep body straight from head to feet",
    checks: [
      { name: "Body Straight", points: [12, 24, 28], minAngle: 170, maxAngle: 190 },
      { name: "Hip Position", points: [11, 23, 25], minAngle: 160, maxAngle: 200 },
    ],
  },
  lunge: {
    name: "Lunges",
    repType: "contract-extend", // down → up → down
    noExerciseWarning: "⚠️ You are not doing lunges!\n\nPlease:\n• Stand in front of camera\n• Show your full body\n• Step forward and bend both knees\n• Keep your back straight",
    checks: [
      { name: "Front Knee Angle", points: [24, 26, 28], minAngle: 70, maxAngle: 160 }, // Extended range
      { name: "Back Knee Angle", points: [23, 25, 27], minAngle: 70, maxAngle: 160 },
      { name: "Upper Body Straight", points: [12, 24, 26], minAngle: 160, maxAngle: 190 },
    ],
  },
  shoulder: {
    name: "Shoulder Press",
    repType: "extend-contract", // up → down → up (reversed)
    noExerciseWarning: "⚠️ You are not doing shoulder press!\n\nPlease:\n• Stand in front of camera\n• Show your full upper body\n• Raise your arms above your head\n• Keep your back straight",
    checks: [
      { name: "Right Shoulder Angle", points: [14, 12, 24], minAngle: 70, maxAngle: 160 }, // Main movement - reordered
      { name: "Right Elbow Angle", points: [12, 14, 16], minAngle: 140, maxAngle: 180 },
      { name: "Left Elbow Angle", points: [11, 13, 15], minAngle: 140, maxAngle: 180 },
    ],
  },
  jumpingjack: {
    name: "Jumping Jacks",
    repType: "extend-contract", // arms up → down → up
    noExerciseWarning: "⚠️ You are not doing jumping jacks!\n\nPlease:\n• Stand in front of camera\n• Show your full body\n• Jump and spread arms and legs\n• Return to starting position",
    checks: [
      { name: "Right Arm Raised", points: [12, 14, 16], minAngle: 90, maxAngle: 180 }, // Extended range
      { name: "Left Arm Raised", points: [11, 13, 15], minAngle: 90, maxAngle: 180 },
      { name: "Legs Spread", points: [24, 26, 28], minAngle: 160, maxAngle: 190 },
    ],
  },
  situp: {
    name: "Sit-ups",
    repType: "contract-extend", // up → down → up
    noExerciseWarning: "⚠️ You are not doing sit-ups!\n\nPlease:\n• Position camera to see your side view\n• Lie down and show your full body\n• Lift your upper body towards knees\n• Keep feet on ground",
    checks: [
      { name: "Hip Angle", points: [12, 24, 26], minAngle: 30, maxAngle: 90 },
      { name: "Knee Angle", points: [24, 26, 28], minAngle: 70, maxAngle: 110 },
      { name: "Upper Body Lift", points: [0, 12, 24], minAngle: 30, maxAngle: 90 },
    ],
  },
};

const calculateAngle = (p1: any, p2: any, p3: any) => {
  const radians = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
  let angle = Math.abs(radians * 180 / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
};

export default function RecordScreen() {
  const { type } = useLocalSearchParams();
  const router = useRouter();
  const device = useCameraDevice("front");
  const cameraRef = useRef<any>(null);
  
  const [hasPermission, setHasPermission] = useState(false);
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [cameraDims, setCameraDims] = useState({ width: 0, height: 0 });
  const [isRecording, setIsRecording] = useState(false);
  const [recordedData, setRecordedData] = useState<any[]>([]);
  const [currentFeedback, setCurrentFeedback] = useState<string[]>([]);
  const [currentSuggestions, setCurrentSuggestions] = useState<string[]>([]);
  const [currentScore, setCurrentScore] = useState(0);
  const [recordingTime, setRecordingTime] = useState(0);
  const [framesWithoutPerson, setFramesWithoutPerson] = useState(0);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [previousAngles, setPreviousAngles] = useState<number[]>([]);
  const [repCount, setRepCount] = useState(0);
  const [isInRepRange, setIsInRepRange] = useState(false);
  const [repState, setRepState] = useState<'start' | 'contracted' | 'extended'>('start'); // Track rep cycle
  const [videoPath, setVideoPath] = useState<string | null>(null); // Store recorded video path
  const videoPathRef = useRef<string | null>(null); // Ref to track video path immediately
  
  // Track min/max angles reached for each check to validate Range of Motion (ROM)
  const [angleRanges, setAngleRanges] = useState<{min: number, max: number}[]>([]);

  const exerciseRules = EXERCISE_RULES[type as string] || EXERCISE_RULES.bicep;

  useEffect(() => {
    (async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === "granted");
    })();
    
    // Reset all states when component mounts (fresh start)
    setRepCount(0);
    setIsInRepRange(false);
    setRepState('start');
    setRecordedData([]);
    setRecordingTime(0);
    setAngleRanges([]);
    setPreviousAngles([]);
    
    // Cleanup: Turn off camera when component unmounts (user leaves screen)
    return () => {
      console.log('Turning off camera - user left recording screen');
      setIsCameraActive(false);
      setIsRecording(false);
      setLandmarks([]);
    };
  }, []);

  // Recording timer
  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const poseDetection = usePoseDetection(
    {
      onResults: (result) => {
        try {
          if (
            result.results &&
            result.results.length > 0 &&
            result.results[0].landmarks &&
            result.results[0].landmarks.length > 0
          ) {
            const rawLandmarks = result.results[0].landmarks[0];
            
            // Validate landmarks before processing
            if (!rawLandmarks || rawLandmarks.length < 33) {
              console.warn('⚠️ Invalid landmarks data');
              return;
            }
            
            // Transform for front camera in portrait mode
            // Rotate 90° AND mirror horizontally so skeleton follows user correctly
            const detectedLandmarks = rawLandmarks.map((landmark: any) => ({
            x: 1 - landmark.y,       // Mirror: 1 - y (so right side shows on right)
            y: 1 - landmark.x,       // Rotate: 1 - x
            z: landmark.z,
            visibility: landmark.visibility,
            presence: landmark.presence,
          }));
          
          setLandmarks(detectedLandmarks);
          
          // Reset no-person counter when person is detected
          if (isRecording) {
            setFramesWithoutPerson(0);
          }
          
          // Analyze and save if recording
          if (isRecording) {
            try {
              const analysis = analyzePose(detectedLandmarks);
              setRecordedData(prev => [...prev, {
                timestamp: Date.now(),
                landmarks: detectedLandmarks,
                ...analysis
              }]);
              setCurrentFeedback(analysis.feedback);
              setCurrentSuggestions(analysis.suggestions);
              setCurrentScore(analysis.score);
            } catch (analysisError) {
              console.error('❌ Error analyzing pose:', analysisError);
            }
          }
        } else {
          setLandmarks([]);
          
          // Count frames without person detection
          if (isRecording) {
            setFramesWithoutPerson(prev => prev + 1);
          }
        }
        } catch (error) {
          console.error('❌ MediaPipe frame processing error:', error);
          // Don't crash the app, just skip this frame
        }
      },
      onError: (error) => {
        console.error("❌ Pose detection error:", error);
        // Don't crash the app
      },
    },
    RunningMode.LIVE_STREAM,
    "pose_landmarker_lite.task",
    {
      delegate: Delegate.CPU,
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }
  );

  const analyzePose = (detectedLandmarks: any[]) => {
    try {
      if (!detectedLandmarks || detectedLandmarks.length < 33) {
        return { score: 0, feedback: [], suggestions: [], angles: [] };
      }

      const feedback: string[] = [];
      const suggestions: string[] = [];
      const currentAngles: number[] = [];
      let correctChecks = 0;
      let inTargetRange = 0;

      exerciseRules.checks.forEach((check: any, checkIndex: number) => {
        try {
          const angle = calculateAngle(
            detectedLandmarks[check.points[0]],
            detectedLandmarks[check.points[1]],
            detectedLandmarks[check.points[2]]
          );
          
          // Validate angle is a valid number
          if (isNaN(angle) || !isFinite(angle)) {
            console.warn(`⚠️ Invalid angle for ${check.name}`);
            currentAngles.push(0);
            return;
          }
          
          currentAngles.push(angle);
      
      // Track min/max angles for ROM validation
      setAngleRanges(prev => {
        const newRanges = [...prev];
        if (!newRanges[checkIndex]) {
          newRanges[checkIndex] = { min: angle, max: angle };
        } else {
          newRanges[checkIndex] = {
            min: Math.min(newRanges[checkIndex].min, angle),
            max: Math.max(newRanges[checkIndex].max, angle)
          };
        }
        return newRanges;
      });

      if (angle >= check.minAngle && angle <= check.maxAngle) {
        correctChecks++;
        inTargetRange++;
        feedback.push(`✅ ${check.name}: Perfect (${Math.round(angle)}°)`);
      } else {
        // Only show error for required checks (like "Keep Back Straight")
        if (check.required !== false) {
          if (angle < check.minAngle) {
            feedback.push(`❌ ${check.name}: Too straight (${Math.round(angle)}°)`);
            
            if (check.name.includes("Elbow")) {
              suggestions.push(`💡 Bend your elbow more - aim for ${check.minAngle}-${check.maxAngle}°`);
            } else if (check.name.includes("Knee")) {
              suggestions.push(`💡 Squat deeper - bend knees to ${check.minAngle}-${check.maxAngle}°`);
            } else if (check.name.includes("Back")) {
              suggestions.push(`💡 Keep your back straighter - maintain ${check.minAngle}-${check.maxAngle}° angle`);
            }
          } else {
            feedback.push(`❌ ${check.name}: Too bent (${Math.round(angle)}°)`);
            
            if (check.name.includes("Elbow")) {
              suggestions.push(`💡 Straighten your elbow more - aim for ${check.minAngle}-${check.maxAngle}°`);
            } else if (check.name.includes("Knee")) {
              suggestions.push(`💡 Don't squat too deep - keep knees at ${check.minAngle}-${check.maxAngle}°`);
            } else if (check.name.includes("Back")) {
              suggestions.push(`💡 Straighten your back - avoid bending forward`);
            } else if (check.name.includes("Body")) {
              suggestions.push(`💡 Keep body aligned - maintain straight line from head to feet`);
            }
          }
        }
      }
        } catch (checkError) {
          console.log(`❌ Error processing check ${check.name}:`, checkError);
        }
    });

    // For bicep curls, check if at least ONE arm is in range (not both required)
    const requireAllChecks = exerciseRules.requireAllChecks !== false;
    const hasAtLeastOneArmInRange = exerciseRules.checks.some((check: any, idx: number) => {
      if (check.name.includes("Elbow")) {
        const angle = currentAngles[idx];
        return angle >= check.minAngle && angle <= check.maxAngle;
      }
      return false;
    });
    
    // Check if required checks pass (like "Keep Back Straight")
    const requiredChecksPassed = exerciseRules.checks.every((check: any, idx: number) => {
      if (check.required === true) {
        const angle = currentAngles[idx];
        return angle >= check.minAngle && angle <= check.maxAngle;
      }
      return true; // Non-required checks don't block
    });

    // Check if there's SIGNIFICANT movement in the RELEVANT body parts
    // For bicep: only check arm angles (not back/legs)
    // For squat: only check leg angles (not arms)
    let hasSignificantMovement = false;
    if (previousAngles.length > 0) {
      let totalMovement = 0;
      
      // Only check movement in the primary exercise angles (first 2 checks usually)
      // This prevents false negatives when other body parts are stable
      const primaryChecks = Math.min(2, currentAngles.length);
      
      for (let i = 0; i < primaryChecks; i++) {
        const angleDiff = Math.abs(currentAngles[i] - previousAngles[i]);
        totalMovement += angleDiff;
      }
      
      // Need at least 15° total movement in primary body parts (reduced from 20°)
      hasSignificantMovement = totalMovement > 15;
      
      if (hasSignificantMovement) {
        console.log(`🏃 Movement detected: ${Math.round(totalMovement)}° in primary angles`);
      }
    }
    
    setPreviousAngles(currentAngles);

    // ===== STRICT REP COUNTING - ONLY COUNT PERFECT REPS =====
    // Only count reps when user is performing exercise with correct form
    // If not doing exercise properly, don't count any reps
    
    // Skip rep counting for static hold exercises
    if (exerciseRules.repType === 'hold') {
      // For plank, just track time held in correct position
      // Don't count reps
    } else {
      // Use the first angle check as reference (main movement angle)
      if (currentAngles.length > 0 && exerciseRules.checks.length > 0) {
        const mainAngle = currentAngles[0];
        const mainCheck = exerciseRules.checks[0];
        
        // Check if angle is within valid exercise range
        const isInValidRange = mainAngle >= mainCheck.minAngle && mainAngle <= mainCheck.maxAngle;
        
        // Add hysteresis buffer (10° on each side of midpoint)
        const midPoint = (mainCheck.minAngle + mainCheck.maxAngle) / 2;
        const contractedThreshold = midPoint - 10;
        const extendedThreshold = midPoint + 10;
        
        // Determine current position with hysteresis
        const isContracted = mainAngle < contractedThreshold && isInValidRange;
        const isExtended = mainAngle > extendedThreshold && isInValidRange;
        
        // Check if form is correct (all required checks pass)
        const formIsCorrect = exerciseRules.checks.every((check: any, idx: number) => {
          if (check.required === false) return true; // Skip optional checks
          const angle = currentAngles[idx];
          return angle >= check.minAngle && angle <= check.maxAngle;
        });
        
        console.log(`📊 Angle: ${Math.round(mainAngle)}° | State: ${repState} | Form: ${formIsCorrect ? '✅' : '❌'} | In Range: ${isInValidRange}`);
        
        // ONLY count reps if form is correct
        if (formIsCorrect && isInValidRange) {
          // State machine for rep counting with hysteresis
          if (repState === 'start') {
            // First time - set initial state
            if (isContracted) {
              setRepState('contracted');
              console.log('🎯 Initial state: contracted (form correct)');
            } else if (isExtended) {
              setRepState('extended');
              console.log('🎯 Initial state: extended (form correct)');
            }
          } else if (exerciseRules.repType === 'contract-extend') {
            // For exercises that start contracted (bicep, squat, pushup, lunge, situp)
            // Count rep when going: contracted → extended → contracted
            if (repState === 'contracted' && isExtended) {
              setRepState('extended');
              console.log('🔄 State: contracted → extended (form correct)');
            } else if (repState === 'extended' && isContracted) {
              setRepState('contracted');
              setRepCount(prev => {
                const newCount = prev + 1;
                console.log(`✅ PERFECT REP COUNTED! Total: ${newCount}`);
                return newCount;
              });
            }
          } else if (exerciseRules.repType === 'extend-contract') {
            // For exercises that start extended (shoulder press, jumping jacks)
            // Count rep when going: extended → contracted → extended
            if (repState === 'extended' && isContracted) {
              setRepState('contracted');
              console.log('🔄 State: extended → contracted (form correct)');
            } else if (repState === 'contracted' && isExtended) {
              setRepState('extended');
              setRepCount(prev => {
                const newCount = prev + 1;
                console.log(`✅ PERFECT REP COUNTED! Total: ${newCount}`);
                return newCount;
              });
            }
          }
        } else {
          // Form is incorrect - don't count, but don't reset state either
          // This allows user to correct form mid-rep
          if (!formIsCorrect) {
            console.log('⚠️ Form incorrect - rep not counted');
          }
          if (!isInValidRange) {
            console.log('⚠️ Angle out of range - not performing exercise');
          }
        }
      }
    }

    // Calculate score based on form and movement
    // For bicep: at least one arm in range + back straight
    // For other exercises: all checks must pass
    const currentlyInRange = requireAllChecks 
      ? (inTargetRange === exerciseRules.checks.length) 
      : (hasAtLeastOneArmInRange && requiredChecksPassed);

    // Calculate score - Give score based on correct form
    let score = 0;
    if (currentlyInRange) {
      // Form is correct - give full score
      score = 100;
    } else if (correctChecks > 0) {
      // Partial form - give partial score
      score = Math.round((correctChecks / exerciseRules.checks.length) * 100);
    } else {
      // No correct form
      score = 0;
    }
    
    // If user has counted reps, they're definitely exercising - boost score
    if (repCount > 0 && score < 50) {
      score = Math.max(score, 50); // Minimum 50% if reps are being counted
    }
    
    return { score, feedback, suggestions, angles: currentAngles };
    } catch (error) {
      console.log('❌ Error in analyzePose:', error);
      return { score: 0, feedback: [], suggestions: [], angles: [] };
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      // Stop pose recording first
      setIsRecording(false);
      
      // Stop video recording and wait for it to finish
      if (cameraRef.current) {
        try {
          console.log('Stopping video recording...');
          await cameraRef.current.stopRecording();
          console.log('Video recording stopped');
        } catch (error) {
          console.log('Error stopping video:', error);
        }
      }
      
      // Wait a bit for the video callback to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      const finalVideoPath = videoPathRef.current;
      console.log('📹 Final video path from ref:', finalVideoPath);
      
      if (recordedData.length === 0) {
        // No data recorded at all - show exercise-specific warning
        Alert.alert(
          "No Exercise Detected",
          exerciseRules.noExerciseWarning,
          [{ text: "OK" }]
        );
        return;
      }
      
      // Check if user was mostly not detected (more than 70% frames without person)
      const totalFrames = recordedData.length + framesWithoutPerson;
      const detectionRate = (recordedData.length / totalFrames) * 100;
      
      if (detectionRate < 30) {
        Alert.alert(
          "Poor Detection",
          `⚠️ You were not visible in most of the recording (${Math.round(detectionRate)}% detected).\n\n` +
          exerciseRules.noExerciseWarning.replace("⚠️ You are not doing", "Please ensure you are doing") +
          "\n\nTry recording again.",
          [{ text: "OK" }]
        );
        setFramesWithoutPerson(0);
        return;
      }
      
      if (recordedData.length > 0) {
        // Calculate real statistics from recorded data
        const totalScore = recordedData.reduce((sum, frame) => sum + frame.score, 0);
        const avgScore = Math.round(totalScore / recordedData.length);
        
        // Check if user was actually exercising (score should vary)
        const scores = recordedData.map(frame => frame.score);
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const scoreVariation = maxScore - minScore;
        
        // Count how many frames had 0 score (no movement)
        const zeroScoreFrames = scores.filter(s => s === 0).length;
        const zeroScorePercentage = (zeroScoreFrames / scores.length) * 100;
        
        // Use the actual rep count from state (already tracked during recording)
        const detectedReps = repCount;
        console.log('📊 Validation - Reps detected:', detectedReps);
        console.log('📊 Validation - Avg score:', avgScore);
        console.log('📊 Validation - Zero score %:', zeroScorePercentage);
        
        // For static hold exercises (plank), skip rep validation
        if (exerciseRules.repType === 'hold') {
          // For plank, just check if they held the position
          if (avgScore < 50) {
            Alert.alert(
              "Poor Form",
              "⚠️ You didn't maintain proper plank position!\n\n" +
              exerciseRules.noExerciseWarning +
              "\n\nHold the position with correct form.",
              [{ text: "OK" }]
            );
            return;
          }
        } else {
          // For rep-based exercises, need at least 1 rep
          if (detectedReps < 1) {
            Alert.alert(
              "No Perfect Reps Detected",
              `⚠️ No reps with perfect form detected!\n\n` +
              "Reps are only counted when:\n" +
              "• All body parts are in correct position\n" +
              "• You complete full range of motion\n" +
              "• Form is maintained throughout\n\n" +
              exerciseRules.noExerciseWarning +
              "\n\nPerform complete reps with proper form.",
              [{ text: "OK" }]
            );
            return;
          }
        }
        
        // If reps were counted, user is definitely exercising - skip zero score check
        if (detectedReps >= 1) {
          console.log('✅ Reps counted - skipping zero score validation');
        } else if (zeroScorePercentage > 70) {
          // Only show this warning if NO reps were counted
          console.log(`❌ Too many zero-score frames: ${Math.round(zeroScorePercentage)}%`);
          Alert.alert(
            "Low Exercise Detection",
            "⚠️ Low exercise movement detected!\n\n" +
            `Only ${Math.round(100 - zeroScorePercentage)}% of frames showed valid exercise form.\n\n` +
            "This might mean:\n" +
            "• Angles not in target range\n" +
            "• Form not maintained\n" +
            "• Camera angle issues\n\n" +
            "💡 TIP: Maintain proper form throughout the exercise.",
            [
              { text: "Continue Anyway", onPress: () => {
                // Allow user to continue despite low score
              }},
              { text: "Try Again" }
            ]
          );
          return;
        }
        
        // Score variation check removed - too strict
        // Users can have consistent form which gives flat scores
        
        // Count issues by check name
        const issueMap: any = {};
        recordedData.forEach(frame => {
          frame.feedback.forEach((fb: string) => {
            if (fb.startsWith('❌')) {
              // Extract check name from feedback
              const match = fb.match(/❌ ([^:]+):/);
              if (match) {
                const checkName = match[1];
                issueMap[checkName] = (issueMap[checkName] || 0) + 1;
              }
            }
          });
        });
        
        // Get top 3 issues with suggestions
        const topIssues = Object.entries(issueMap)
          .map(([issue, count]) => {
            // Find matching check to get suggestion
            const check = exerciseRules.checks.find((c: any) => c.name === issue);
            let suggestion = "Focus on maintaining proper form";
            
            if (check) {
              if (check.name.includes("Elbow")) {
                suggestion = `Maintain elbow angle between ${check.minAngle}-${check.maxAngle}°`;
              } else if (check.name.includes("Knee")) {
                suggestion = `Keep knee angle between ${check.minAngle}-${check.maxAngle}°`;
              } else if (check.name.includes("Back")) {
                suggestion = `Keep your back straight at ${check.minAngle}-${check.maxAngle}° angle`;
              } else if (check.name.includes("Body")) {
                suggestion = "Maintain straight body alignment throughout";
              } else if (check.name.includes("Hip")) {
                suggestion = "Keep hips aligned properly";
              }
            }
            
            return { issue, count, suggestion };
          })
          .sort((a, b) => (b.count as number) - (a.count as number))
          .slice(0, 3);
        
        // Turn off camera before navigating
        setIsCameraActive(false);
        
        // Save recorded data to pass to playback screen
        // Also prepare data for upload/storage
        const uploadData = {
          videoPath: finalVideoPath,
          skeletonData: recordedData.map(frame => ({
            timestamp: frame.timestamp,
            landmarks: frame.landmarks,
            score: frame.score
          })),
          metadata: {
            exerciseType: type,
            duration: recordingTime,
            avgScore: avgScore,
            repCount: repCount,
            totalFrames: recordedData.length,
            recordedAt: new Date().toISOString()
          }
        };
        
        console.log('📦 Exercise data prepared for upload');
        console.log('📹 Final video path:', finalVideoPath);
        
        // Store in global variable (temporary solution - in production use AsyncStorage or context)
        (global as any).recordedExerciseData = {
          frames: recordedData,
          exerciseRules: exerciseRules,
          cameraDims: cameraDims,
          videoPath: finalVideoPath, // Add video path
          uploadData: uploadData // Data ready for upload
        };
        
        // Navigate to playback with real data
        Alert.alert(
          "Recording Complete",
          `Recorded ${recordingTime}s with ${recordedData.length} frames. View analysis?`,
          [
            { 
              text: "Cancel", 
              style: "cancel",
              onPress: () => {
                // Turn camera back on if user cancels
                setIsCameraActive(true);
              }
            },
            {
              text: "View Analysis",
              onPress: () => {
                router.push({
                  pathname: "/playback",
                  params: {
                    type: type as string,
                    dataLength: recordedData.length,
                    duration: recordingTime,
                    avgScore: avgScore,
                    issuesData: JSON.stringify(topIssues),
                    hasVideo: videoPath ? 'true' : 'false'
                  }
                } as any);
              }
            }
          ]
        );
      }
    } else {
      // Start video recording
      if (cameraRef.current) {
        try {
          cameraRef.current.startRecording({
            onRecordingFinished: (video: any) => {
              console.log('✅ Video saved to:', video.path);
              setVideoPath(video.path);
              videoPathRef.current = video.path; // Store in ref immediately
            },
            onRecordingError: (error: any) => {
              console.log('❌ Recording error:', error);
            },
          });
          console.log('🎥 Video recording started');
        } catch (error) {
          console.log('Error starting video:', error);
        }
      }
      
      // Start pose recording
      setIsRecording(true);
      setRecordedData([]);
      setRecordingTime(0);
      setFramesWithoutPerson(0);
      setRepCount(0);
      setIsInRepRange(false);
      setRepState('start'); // Reset rep state
      setPreviousAngles([]);
      setAngleRanges([]); // Reset ROM tracking
      setVideoPath(null); // Reset video path
      videoPathRef.current = null; // Reset ref
    }
  };

  if (!device || !hasPermission) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading camera...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera with pose overlay */}
      <View 
        style={styles.cameraContainer}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          console.log('📐 Container dimensions:', width, 'x', height);
          setCameraDims({ width, height });
        }}
      >
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isCameraActive}
          pixelFormat="rgb"
          frameProcessor={poseDetection.frameProcessor}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            console.log('📷 Camera dimensions:', width, 'x', height);
            poseDetection.cameraViewLayoutChangeHandler(event);
          }}
        />

        {/* Pose skeleton overlay */}
        {cameraDims.width > 0 && cameraDims.height > 0 && landmarks.length > 0 && (
          <Svg 
            style={[StyleSheet.absoluteFill, { position: 'absolute', top: 0, left: 0 }]}
            width={cameraDims.width}
            height={cameraDims.height}
            viewBox={`0 0 ${cameraDims.width} ${cameraDims.height}`}
          >
            {/* Draw skeleton lines */}
            {KnownPoseLandmarkConnections.map((connection, index) => {
              const [startIdx, endIdx] = connection;
              const start = landmarks[startIdx];
              const end = landmarks[endIdx];

              if (!start || !end || start.visibility < 0.5 || end.visibility < 0.5) return null;

              return (
                <Line
                  key={`line-${index}`}
                  x1={start.x * cameraDims.width}
                  y1={start.y * cameraDims.height}
                  x2={end.x * cameraDims.width}
                  y2={end.y * cameraDims.height}
                  stroke="#00FF00"
                  strokeWidth="3"
                />
              );
            })}

            {/* Draw landmark points */}
            {landmarks.map((landmark, index) => {
              if (landmark.visibility < 0.5) return null;
              
              return (
                <Circle
                  key={`point-${index}`}
                  cx={landmark.x * cameraDims.width}
                  cy={landmark.y * cameraDims.height}
                  r="6"
                  fill="#FF0000"
                />
              );
            })}
          </Svg>
        )}

        {/* Debug info overlay - Bottom Left */}
        {landmarks.length > 0 && (
          <View style={styles.debugOverlay}>
            <Text style={styles.debugText}>
              👤 Detected: {landmarks.length} points
            </Text>
            <Text style={styles.debugText}>
              📐 Camera: {cameraDims.width}x{cameraDims.height}
            </Text>
            {landmarks[0] && (
              <Text style={styles.debugText}>
                🎯 Position: ({(landmarks[0].x * 100).toFixed(0)}%, {(landmarks[0].y * 100).toFixed(0)}%)
              </Text>
            )}
          </View>
        )}

        {/* Recording indicator */}
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>REC {recordingTime}s</Text>
          </View>
        )}

        {/* Score overlay */}
        {isRecording && (
          <View style={styles.scoreOverlay}>
            <Text style={styles.scoreText}>Score: {currentScore}%</Text>
            <Text style={styles.framesText}>{recordedData.length} frames</Text>
            <Text style={styles.repsText}>Reps: {repCount}</Text>
            
            {/* Range of Motion Progress */}
            {angleRanges.length > 0 && (
              <View style={styles.romIndicator}>
                <Text style={styles.romTitle}>📊 Range of Motion:</Text>
                {exerciseRules.checks.map((check: any, index: number) => {
                  if (!angleRanges[index]) return null;
                  const { min, max } = angleRanges[index];
                  const actualRange = max - min;
                  const requiredRange = check.maxAngle - check.minAngle;
                  const romPercentage = Math.min(100, (actualRange / requiredRange) * 100);
                  
                  return (
                    <View key={index} style={styles.romItem}>
                      <Text style={[
                        styles.romText,
                        { color: romPercentage >= 60 ? '#00FF00' : '#FF6B6B' }
                      ]}>
                        {check.name.split(' ')[0]}: {Math.round(romPercentage)}%
                      </Text>
                      <Text style={styles.romRange}>
                        {Math.round(min)}° - {Math.round(max)}°
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
            
            {/* Angle indicators */}
            <View style={styles.angleIndicators}>
              <Text style={styles.angleLabel}>Target Angles:</Text>
              {exerciseRules.checks.map((check: any, index: number) => (
                <Text key={index} style={styles.angleRange}>
                  {check.name}: {check.minAngle}°-{check.maxAngle}°
                </Text>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <Text style={styles.exerciseTitle}>{exerciseRules.name}</Text>
        
        <TouchableOpacity
          style={[styles.recordButton, isRecording && styles.recordButtonActive]}
          onPress={toggleRecording}
        >
          <Text style={styles.recordButtonText}>
            {isRecording ? "⏹ Stop Recording" : "⏺ Start Recording"}
          </Text>
        </TouchableOpacity>

        {/* Live feedback */}
        {isRecording && (currentFeedback.length > 0 || currentSuggestions.length > 0) && (
          <View style={styles.feedbackBox}>
            <Text style={styles.feedbackTitle}>Live Feedback:</Text>
            {currentFeedback.map((fb, i) => (
              <Text key={`fb-${i}`} style={styles.feedbackText}>{fb}</Text>
            ))}
            
            {currentSuggestions.length > 0 && (
              <>
                <Text style={styles.suggestionsTitle}>💡 Corrections:</Text>
                {currentSuggestions.map((sg, i) => (
                  <Text key={`sg-${i}`} style={styles.suggestionText}>{sg}</Text>
                ))}
              </>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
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
    fontSize: 16,
  },
  cameraContainer: {
    flex: 2,
    position: "relative",
  },
  recordingIndicator: {
    position: "absolute",
    top: 50,
    left: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 0, 0, 0.8)",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#fff",
    marginRight: 8,
  },
  recordingText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  debugOverlay: {
    position: "absolute",
    bottom: 20,
    left: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  debugText: {
    color: "#00FF00",
    fontSize: 11,
    marginVertical: 2,
    fontFamily: "monospace",
  },
  scoreOverlay: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 15,
    borderRadius: 10,
    minWidth: 150,
  },
  scoreText: {
    color: "#00FF00",
    fontSize: 20,
    fontWeight: "bold",
  },
  framesText: {
    color: "#fff",
    fontSize: 14,
    marginTop: 5,
  },
  repsText: {
    color: "#FFD700",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 8,
  },
  romIndicator: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.3)",
  },
  romTitle: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 6,
  },
  romItem: {
    marginVertical: 3,
  },
  romText: {
    fontSize: 13,
    fontWeight: "bold",
  },
  romRange: {
    color: "#AAA",
    fontSize: 10,
    marginLeft: 5,
  },
  angleIndicators: {
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.3)",
  },
  angleLabel: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 5,
  },
  angleRange: {
    color: "#fff",
    fontSize: 11,
    marginVertical: 2,
  },
  controlsContainer: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  exerciseTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
    textAlign: "center",
  },
  recordButton: {
    backgroundColor: "#f44336",
    borderRadius: 15,
    padding: 20,
    alignItems: "center",
    marginBottom: 15,
  },
  recordButtonActive: {
    backgroundColor: "#ff5722",
  },
  recordButtonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  feedbackBox: {
    backgroundColor: "#f5f5f5",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    maxHeight: 200,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  feedbackText: {
    fontSize: 14,
    color: "#333",
    marginVertical: 3,
  },
  suggestionsTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#ff9800",
    marginTop: 10,
    marginBottom: 5,
  },
  suggestionText: {
    fontSize: 13,
    color: "#ff6f00",
    marginVertical: 3,
    paddingLeft: 10,
  },
  backButton: {
    backgroundColor: "#2196f3",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

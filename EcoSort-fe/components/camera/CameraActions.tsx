import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CameraActionsProps {
  onTakePicture?: () => void;
  onPickImage?: () => void;
  onToggleFlash?: () => void;
  isFlashOn?: boolean;
  isDetecting?: boolean;
  detectedItem?: any;
  onActionButtonPress?: (action: string) => void;
}

const CameraActions = ({
  onTakePicture,
  onPickImage,
  onToggleFlash,
  isFlashOn = false,
  isDetecting = false,
  detectedItem = null,
  onActionButtonPress,
}: CameraActionsProps) => {
  const [progress, setProgress] = useState(0);

  React.useEffect(() => {
    if (isDetecting) {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);
      return () => clearInterval(interval);
    } else {
      setProgress(0);
    }
  }, [isDetecting]);

  return (
    <View style={styles.bottomSection}>
      {isDetecting && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${progress}%` }
              ]} 
            />
          </View>
        </View>
      )}

      <View style={styles.bottomControls}>
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={onPickImage}
          disabled={isDetecting}
        >
          <Ionicons name="image-outline" size={24} color="#fff" />
          <Text style={styles.buttonLabel}>Thư viện</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.shutterButtonOuter}
          onPress={onTakePicture}
          disabled={isDetecting}
        >
          <View style={[
            styles.shutterButtonInner,
            isDetecting && styles.shutterButtonDetecting
          ]} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[
            styles.secondaryButton,
            isFlashOn && styles.secondaryButtonActive
          ]}
          onPress={onToggleFlash}
          disabled={isDetecting}
        >
          <Ionicons 
            name={isFlashOn ? "flash" : "flash-outline"} 
            size={24} 
            color={isFlashOn ? "#FFD700" : "#fff"} 
          />
          <Text style={styles.buttonLabel}>Flash</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomBadge}>
        <Text style={styles.instructionText}>Hãy chung tay bảo vệ môi trường xanh !</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomSection: {
    paddingBottom: 32,
    width: '100%',
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  progressBar: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#66DF98',
    borderRadius: 2,
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    marginBottom: 20,
  },
  secondaryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonActive: {
    backgroundColor: 'rgba(255, 215, 0, 0.25)',
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 10,
    marginTop: 4,
    fontWeight: '500',
  },
  shutterButtonOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: '#66DF98',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(102, 223, 152, 0.1)',
  },
  shutterButtonInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#66DF98',
  },
  shutterButtonDetecting: {
    backgroundColor: 'rgba(102, 223, 152, 0.6)',
  },
  bottomBadge: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  instructionText: {
    color: '#F1F7F4',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
});

export default CameraActions;

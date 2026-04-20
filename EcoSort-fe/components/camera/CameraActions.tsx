import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CameraActions = () => (
  <View style={styles.bottomSection}>
    <View style={styles.bottomControls}>
      <TouchableOpacity style={styles.secondaryButton}>
        <Ionicons name="image-outline" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.shutterButtonOuter}>
        <View style={styles.shutterButtonInner} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryButton}>
        <Ionicons name="flash-outline" size={24} color="#fff" />
      </TouchableOpacity>
    </View>

    <View style={styles.bottomBadge}>
      <Text style={styles.instructionText}>Giữ máy chắc tay để AI nhận diện tốt nhất</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  bottomSection: {
    paddingBottom: 32,
    width: '100%',
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    marginBottom: 20,
  },
  secondaryButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterButtonOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  shutterButtonInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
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

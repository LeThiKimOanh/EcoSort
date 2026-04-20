import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ScannerFrame = () => (
  <View style={styles.scannerFrameContainer}>
    <View style={styles.scannerFrame}>
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
      <View style={styles.scanLine} />
    </View>
    <View style={styles.hintBox}>
      <View style={styles.hintPill} />
      <Text style={styles.hintText}>Căn chỉnh rác vào giữa khung hình</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  scannerFrameContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  scannerFrame: {
    width: 320,
    height: 320,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderColor: '#66DF98',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 18,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 18,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 18,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 18,
  },
  scanLine: {
    position: 'absolute',
    top: '46%',
    left: '3%',
    right: '3%',
    height: 2,
    backgroundColor: 'rgba(102, 223, 152, 0.95)',
    shadowColor: '#66DF98',
    shadowOpacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 8,
    elevation: 6,
  },
  hintBox: {
    marginTop: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  hintPill: {
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#66DF98',
    marginBottom: 8,
  },
  hintText: {
    color: '#fff',
    fontSize: 13,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});

export default ScannerFrame;

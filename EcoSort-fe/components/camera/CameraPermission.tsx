import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface CameraPermissionProps {
  onRequestPermission: () => void;
}

const CameraPermission: React.FC<CameraPermissionProps> = ({ onRequestPermission }) => (
  <View style={styles.permissionContainer}>
    <Text style={styles.permissionText}>
      Chúng tôi cần quyền truy cập camera để quét rác.
    </Text>
    <TouchableOpacity style={styles.permissionBtn} onPress={onRequestPermission}>
      <Text style={styles.permissionBtnText}>Cấp quyền Camera</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    padding: 20,
  },
  permissionText: {
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 16,
  },
  permissionBtn: {
    backgroundColor: '#0A704F',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  permissionBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default CameraPermission;

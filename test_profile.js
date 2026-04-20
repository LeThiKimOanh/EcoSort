const axios = require('axios');

const testProfile = async () => {
  try {
    // Giả sử token được lưu trong storage, nhưng để test, hardcode một token hợp lệ
    const token = 'your_token_here'; // Thay bằng token thực từ login

    const response = await axios.get('http://192.168.1.17:5000/api/auth/profile', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('Profile:', response.data);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
};

testProfile();
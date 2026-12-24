const { expo } = require('./app.json');

module.exports = () => {
  if (process.env.ECOSOFT_EXPO_GO === '1') {
    return {
      expo: {
        ...expo,
        runtimeVersion: 'exposdk:58.0.0',
      },
    };
  }

  return { expo };
};

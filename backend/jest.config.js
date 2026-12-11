export default {
  testEnvironment: 'node',
  testMatch: ['**/src/tests/**/*.test.js'],
  transform: {},
  testTimeout: 60000,
  verbose: true,
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/tests/**',
    '!src/utils/promoteAdmin.js',
  ],
};

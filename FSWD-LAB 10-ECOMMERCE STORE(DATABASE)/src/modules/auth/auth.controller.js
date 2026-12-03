const authService = require('./auth.service');
const { validateSignup } = require('./auth.validator');

module.exports = {
  signup: async ({ body }) => {
    validateSignup(body);
    return [201, await authService.signup(body)];
  },
  login: async ({ body }) => [200, await authService.login(body)],
  logout: async ({ req }) => {
    await authService.logout(authService.extractToken(req));
    return [200, { message: 'Logged out' }];
  },
  me: ({ user }) => [200, authService.publicUser(authService.requireUser(user))],
};

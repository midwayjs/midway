import { PassportAuthenticator } from '../src/passport/authenticator';

describe('PassportAuthenticator session guard', () => {
  it('logInToSession rejects with the session-support error when req.session is missing', async () => {
    const authenticator = new PassportAuthenticator();
    await expect(
      authenticator.logInToSession({} as any, { id: 1 })
    ).rejects.toThrow(/Login sessions require session support/);
  });

  it('logOutFromSession rejects with the session-support error when req.session is missing', async () => {
    const authenticator = new PassportAuthenticator();
    await expect(authenticator.logOutFromSession({})).rejects.toThrow(
      /Login sessions require session support/
    );
  });
});

import {ConstantsService} from '../services/constants.service';

describe('Client configuration', () => {
  let oConstants: ConstantsService;

  beforeEach(() => {
    oConstants = new ConstantsService();
  });

  it('defaults to active subscriptions when the user or setting is missing', () => {
    expect(oConstants.getConfig()).toEqual({activateSubscriptions: true});
    for (const oConfig of [undefined, null, {}]) {
      oConstants.setUser({config: oConfig});
      expect(oConstants.getConfig()).toEqual({activateSubscriptions: true});
    }
  });

  it('returns the saved server setting and updates when the user changes', () => {
    oConstants.setUser({config: {activateSubscriptions: false}});
    expect(oConstants.getConfig()).toEqual({activateSubscriptions: false});
    oConstants.setUser({config: {activateSubscriptions: true}});
    expect(oConstants.getConfig()).toEqual({activateSubscriptions: true});
    oConstants.resetUser();
    expect(oConstants.getConfig()).toEqual({activateSubscriptions: true});
  });
});

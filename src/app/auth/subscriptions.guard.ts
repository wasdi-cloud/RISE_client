import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {ConstantsService} from '../services/constants.service';

export const subscriptionsGuard: CanActivateFn = () => {
  const oConstants = inject(ConstantsService);
  return oConstants.getConfig().activateSubscriptions
    ? true
    : inject(Router).parseUrl('/account/user');
};

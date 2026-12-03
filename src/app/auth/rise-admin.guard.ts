import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {catchError, map, of} from 'rxjs';
import {UserService} from '../services/api/user.service';
import {ConstantsService} from '../services/constants.service';
import {UserRole} from '../models/UserRole';

export const riseAdminGuard: CanActivateFn = () => {
  const oUsers = inject(UserService);
  const oConstants = inject(ConstantsService);
  const oRouter = inject(Router);
  return oUsers.getUser().pipe(
    map(oUser => {
      oConstants.setUser(oUser);
      return oUser?.role === UserRole.RISE_ADMIN ? true : oRouter.parseUrl('/dashboard');
    }),
    catchError(() => of(oRouter.parseUrl('/login'))),
  );
};

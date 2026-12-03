import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ActivatedRoute, provideRouter, Router, RouterOutlet} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {TranslateModule} from '@ngx-translate/core';
import {of, Subject, throwError} from 'rxjs';
import {routes} from '../app.routes';
import {authGuard} from '../auth/auth.guard';
import {subscriptionsGuard} from '../auth/subscriptions.guard';
import {RiseUserMenuComponent} from '../components/rise-user-menu/rise-user-menu.component';
import {UserRole} from '../models/UserRole';
import {AreaService} from '../services/api/area.service';
import {AuthService} from '../services/api/auth.service';
import {UserService} from '../services/api/user.service';
import {ConstantsService} from '../services/constants.service';
import {MapService} from '../services/map.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';
import {AccountComponent} from '../views/account/account.component';
import {riseAdminGuard} from '../auth/rise-admin.guard';
import {AdminService} from '../services/api/admin.service';

describe('Subscription navigation', () => {
  let oConstants: ConstantsService;
  let oRouter: {url: string; events: Subject<unknown>; navigateByUrl: jasmine.Spy};
  let oUserService: {getUser: jasmine.Spy};

  beforeEach(async () => {
    oConstants = new ConstantsService();
    oRouter = {url: '/dashboard', events: new Subject(), navigateByUrl: jasmine.createSpy('navigateByUrl')};
    oUserService = {getUser: jasmine.createSpy().and.returnValue(of({
      role: UserRole.HQ, config: {activateSubscriptions: false},
    }))};
    await TestBed.configureTestingModule({
      imports: [AccountComponent, RiseUserMenuComponent, TranslateModule.forRoot()],
      providers: [
        {provide: ConstantsService, useValue: oConstants},
        {provide: Router, useValue: oRouter},
        {provide: ActivatedRoute, useValue: {}},
        {provide: UserService, useValue: oUserService},
        {provide: AreaService, useValue: {getAreaCount: () => of(0)}},
        ...[AuthService, MapService, NotificationsDialogsService]
          .map(provide => ({provide, useValue: {}})),
      ],
    })
      .overrideComponent(AccountComponent, {set: {template: '', imports: []}})
      .overrideComponent(RiseUserMenuComponent, {set: {template: '', imports: []}})
      .compileComponents();
  });

  for (const bActive of [true, false]) {
    it(`shows subscription links according to the setting: ${bActive}`, () => {
      oConstants.setUser({role: UserRole.HQ, config: {activateSubscriptions: bActive}});
      const oAccount = TestBed.createComponent(AccountComponent);
      oAccount.detectChanges();
      expect(oAccount.componentInstance.m_aoAccountButtons.some(item => item.route === 'subscriptions')).toBe(bActive);
      for (const sPath of ['/dashboard', '/monitor/area', '/account/user']) {
        oRouter.url = sPath;
        const oMenu = TestBed.createComponent(RiseUserMenuComponent);
        oMenu.detectChanges();
        expect(oMenu.componentInstance.m_aoMenuItems.some(item => item.name === 'subscriptions'))
          .withContext(sPath).toBe(bActive && !sPath.startsWith('/account'));
        oMenu.destroy();
      }
      oAccount.destroy();
    });
  }

  it('uses the fetched user config when the user was not cached', () => {
    const oAccount = TestBed.createComponent(AccountComponent);
    oAccount.detectChanges();
    expect(oAccount.componentInstance.m_aoAccountButtons.some(item => item.route === 'subscriptions')).toBeFalse();
    oConstants.resetUser();
    const oMenu = TestBed.createComponent(RiseUserMenuComponent);
    oMenu.detectChanges();
    expect(oMenu.componentInstance.m_aoMenuItems.some(item => item.name === 'subscriptions')).toBeFalse();
    oMenu.destroy();
    oAccount.destroy();
  });

  it('keeps field user restrictions when subscriptions are enabled', () => {
    oConstants.setUser({role: UserRole.FIELD, config: {activateSubscriptions: true}});
    const oFixture = TestBed.createComponent(RiseUserMenuComponent);
    oFixture.detectChanges();
    expect(oFixture.componentInstance.m_aoMenuItems.some(item => item.name === 'subscriptions')).toBeFalse();
    expect(oFixture.componentInstance.m_aoMenuItems.some(item => item.name === 'organization')).toBeFalse();
    expect(oFixture.componentInstance.m_aoMenuItems.some(item => item.name === 'admin')).toBeFalse();
    oFixture.destroy();
  });

  it('offers the administration dashboard only to super-admins', () => {
    oConstants.setUser({role: UserRole.RISE_ADMIN, config: {activateSubscriptions: false}});
    const oFixture = TestBed.createComponent(RiseUserMenuComponent);
    oFixture.detectChanges();
    expect(oFixture.componentInstance.m_aoMenuItems.some(item => item.name === 'admin')).toBeTrue();
    oFixture.componentInstance.handleClick('admin');
    expect(oRouter.navigateByUrl).toHaveBeenCalledWith('account/admin');
    oFixture.destroy();
  });

  for (const role of [UserRole.ADMIN, UserRole.HQ, UserRole.FIELD, UserRole.RISE_ADMIN]) {
    it(`shows the super-admin account sidebar item only for RISE_ADMIN, current role: ${role}`, () => {
      oConstants.setUser({role, config: {activateSubscriptions: false}});
      const fixture = TestBed.createComponent(AccountComponent);
      fixture.detectChanges();
      const buttons = fixture.componentInstance.m_aoAccountButtons;
      expect(buttons.some(item => item.route === 'admin')).toBe(role === UserRole.RISE_ADMIN);
      if (role === UserRole.RISE_ADMIN) {
        expect(buttons.map(item => item.route)).toEqual(['user', 'organization', 'area-of-operations', 'admin']);
      }
      fixture.destroy();
    });
  }

  it('keeps the subscription button hidden if refreshing a user without a role fails', () => {
    oConstants.setUser({role: null, config: {activateSubscriptions: false}});
    oUserService.getUser.and.returnValue(throwError(() => new Error('User request failed')));
    const oFixture = TestBed.createComponent(AccountComponent);
    oFixture.detectChanges();
    expect(oFixture.componentInstance.m_aoAccountButtons.some(item => item.route === 'subscriptions')).toBeFalse();
    expect(oFixture.componentInstance.m_aoAccountButtons.some(item => item.route === 'admin')).toBeFalse();
    oFixture.destroy();
  });
});

@Component({standalone: true, imports: [RouterOutlet], template: '<router-outlet />'})
class TestAccountLayout {}

@Component({standalone: true, template: ''})
class TestPage {}

describe('Super-admin account navigation', () => {
  it('uses the protected account layout and redirects the old standalone URL', () => {
    const accountRoute = routes.find(route => route.path === 'account');
    expect(accountRoute?.component).toBe(AccountComponent);
    expect(accountRoute?.canActivate).toContain(authGuard);
    expect(accountRoute?.children?.find(route => route.path === 'admin')?.canActivate).toContain(riseAdminGuard);
    expect(routes.find(route => route.path === 'admin')?.redirectTo).toBe('account/admin');
  });

  for (const role of [UserRole.RISE_ADMIN, UserRole.ADMIN, UserRole.FIELD]) {
    it(`navigates through the account layout and enforces the role for ${role}`, async () => {
      const constants = new ConstantsService();
      const accountRoute = routes.find(route => route.path === 'account');
      if (!accountRoute) throw new Error('Missing account route');
      const getUsers = jasmine.createSpy('getUsers').and.returnValue(of({items: [], total: 0}));
      TestBed.configureTestingModule({
        imports: [TranslateModule.forRoot()],
        providers: [
          provideRouter([
            {path: 'admin', redirectTo: 'account/admin', pathMatch: 'full'},
            {...accountRoute, component: TestAccountLayout},
            {path: 'dashboard', component: TestPage},
          ]),
          {provide: ConstantsService, useValue: constants},
          {provide: UserService, useValue: {getUser: () => of({role})}},
          {provide: AuthService, useValue: {getTokenObject: () => ({access_token: 'token'})}},
          {provide: AdminService, useValue: {getUsers}},
          {provide: NotificationsDialogsService, useValue: {}},
        ],
      });
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/admin');
      expect(TestBed.inject(Router).url).toBe(role === UserRole.RISE_ADMIN ? '/account/admin' : '/dashboard');
      expect(getUsers).toHaveBeenCalledTimes(role === UserRole.RISE_ADMIN ? 1 : 0);
      if (role === UserRole.RISE_ADMIN) {
        expect(harness.routeDebugElement?.componentInstance instanceof TestAccountLayout).toBeTrue();
        expect(harness.routeNativeElement?.querySelector('rise-admin')).not.toBeNull();
        expect(harness.routeNativeElement?.querySelector('rise-toolbar')).toBeNull();
      }
    });
  }
});

describe('Subscription route guard', () => {
  it('is attached to the real subscription route', () => {
    const oAccountRoute = routes.find(route => route.path === 'account');
    const oSubscriptions = oAccountRoute?.children?.find(route => route.path === 'subscriptions');
    expect(oAccountRoute?.canActivate).toContain(authGuard);
    expect(oSubscriptions?.canActivate).toContain(subscriptionsGuard);
  });

  for (const bActive of [true, false]) {
    it(`loads config before navigating when subscriptions enabled is ${bActive}`, async () => {
      const oConstants = new ConstantsService();
      const oUserService = {getUser: jasmine.createSpy().and.returnValue(of({
        role: UserRole.HQ, config: {activateSubscriptions: bActive},
      }))};
      TestBed.configureTestingModule({
        providers: [
          provideRouter([{
            path: 'account', component: TestAccountLayout, canActivate: [authGuard], children: [
              {path: 'user', component: TestPage},
              {path: 'subscriptions', component: TestPage, canActivate: [subscriptionsGuard]},
            ],
          }]),
          {provide: ConstantsService, useValue: oConstants},
          {provide: UserService, useValue: oUserService},
          {provide: AuthService, useValue: {getTokenObject: () => ({access_token: 'token'})}},
        ],
      });
      const oHarness = await RouterTestingHarness.create();
      await oHarness.navigateByUrl('/account/subscriptions');
      expect(oUserService.getUser).toHaveBeenCalledTimes(1);
      expect(TestBed.inject(Router).url).toBe(bActive ? '/account/subscriptions' : '/account/user');
    });
  }

  it('preserves subscriptions when the server does not send config', async () => {
    const oConstants = new ConstantsService();
    oConstants.setUser({role: UserRole.HQ});
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{path: 'account/subscriptions', component: TestPage, canActivate: [subscriptionsGuard]}]),
        {provide: ConstantsService, useValue: oConstants},
      ],
    });
    const oHarness = await RouterTestingHarness.create();
    await oHarness.navigateByUrl('/account/subscriptions');
    expect(TestBed.inject(Router).url).toBe('/account/subscriptions');
  });
});

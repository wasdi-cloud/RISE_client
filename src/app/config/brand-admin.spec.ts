import {TestBed} from '@angular/core/testing';
import {provideRouter, Router, ActivatedRouteSnapshot, RouterStateSnapshot} from '@angular/router';
import {TranslateModule} from '@ngx-translate/core';
import {of, firstValueFrom, isObservable, throwError} from 'rxjs';
import {riseAdminGuard} from '../auth/rise-admin.guard';
import {UserService} from '../services/api/user.service';
import {UserRole} from '../models/UserRole';
import {ConstantsService} from '../services/constants.service';
import {AdminService} from '../services/api/admin.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';
import {AdminComponent} from '../views/admin/admin.component';
import {BRAND_CONFIG, RISE_BRAND, EMERGENCY_BRAND} from './brand.config';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

describe('Organisation permission API', () => {
  for (const canCreateArea of [true, false]) {
    it(`sends the boolean value ${canCreateArea} to the organisation admin endpoint`, () => {
      TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
      TestBed.inject(AdminService).updateAreaCreation('org/id', canCreateArea).subscribe();
      const http = TestBed.inject(HttpTestingController);
      const request = http.expectOne(req => req.url.endsWith('/admin/organizations/org%2Fid/area-creation'));
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({canCreateArea});
      request.flush(null);
      http.verify();
    });
  }
});

describe('Super-admin route', () => {
  for (const role of [UserRole.ADMIN, UserRole.HQ, UserRole.FIELD, UserRole.RISE_ADMIN]) {
    it(`checks the server role for ${role}, rather than trusting a cached super-admin`, async () => {
      const constants = new ConstantsService();
      constants.setUser({role: UserRole.RISE_ADMIN});
      TestBed.configureTestingModule({providers: [
        provideRouter([]),
        {provide: ConstantsService, useValue: constants},
        {provide: UserService, useValue: {getUser: () => of({role})}},
      ]});
      const result = TestBed.runInInjectionContext(() => riseAdminGuard(
        new ActivatedRouteSnapshot(), {url: '/account/admin'} as RouterStateSnapshot));
      expect(isObservable(result)).toBeTrue();
      if (!isObservable(result)) throw new Error('Expected server role request');
      const value = await firstValueFrom(result);
      if (role === UserRole.RISE_ADMIN) expect(value).toBeTrue();
      else expect(TestBed.inject(Router).serializeUrl(value as ReturnType<Router['parseUrl']>)).toBe('/dashboard');
    });
  }
});

for (const brand of [RISE_BRAND, EMERGENCY_BRAND]) {
  describe(`${brand.id} super-admin dashboard`, () => {
    let api: jasmine.SpyObj<AdminService>;
    let notifications: jasmine.SpyObj<NotificationsDialogsService>;
    let previousBrand: string | null;
    beforeEach(async () => {
      previousBrand = document.documentElement.getAttribute('data-brand');
      document.documentElement.setAttribute('data-brand', brand.id);
      api = jasmine.createSpyObj('AdminService', ['getUsers', 'getOrganizations', 'deleteUser', 'deleteOrganization', 'updateAreaCreation']);
      api.getUsers.and.returnValue(of({items: [
        {id: 'admin', userId: 'root', role: 'RISE_ADMIN'}, {id: 'user', email: 'user@example.test', role: 'HQ'},
      ], total: 26}));
      api.getOrganizations.and.returnValue(of({items: [{id: 'org', name: 'Test org'}], total: 1}));
      api.deleteUser.and.returnValue(of(undefined));
      api.deleteOrganization.and.returnValue(of(undefined));
      api.updateAreaCreation.and.returnValue(of(undefined));
      notifications = jasmine.createSpyObj('Notifications', ['openConfirmationDialog', 'openInfoDialog']);
      notifications.openConfirmationDialog.and.returnValue(of(true));
      await TestBed.configureTestingModule({
        imports: [AdminComponent, TranslateModule.forRoot()],
        providers: [
          {provide: BRAND_CONFIG, useValue: brand},
          {provide: AdminService, useValue: api},
          {provide: NotificationsDialogsService, useValue: notifications},
        ],
      }).compileComponents();
    });

    afterEach(() => {
      if (previousBrand === null) document.documentElement.removeAttribute('data-brand');
      else document.documentElement.setAttribute('data-brand', previousBrand);
    });

    it('protects super-admins and requires confirmation before deleting users', () => {
      const fixture = TestBed.createComponent(AdminComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('rise-toolbar')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('tbody button.delete').length).toBe(1);
      const component = fixture.componentInstance;
      component.deleteUser({id: 'admin', role: 'RISE_ADMIN'});
      expect(notifications.openConfirmationDialog).not.toHaveBeenCalled();
      notifications.openConfirmationDialog.and.returnValue(of(false));
      component.deleteUser({id: 'user'});
      expect(api.deleteUser).not.toHaveBeenCalled();
      notifications.openConfirmationDialog.and.returnValue(of(true));
      component.deleteUser({id: 'user'});
      expect(api.deleteUser).toHaveBeenCalledWith('user');
      expect(api.getUsers).toHaveBeenCalledTimes(2);
      fixture.destroy();
    });

    it('renders readable theme colours and escapes the record name in confirmation', () => {
      const fixture = TestBed.createComponent(AdminComponent);
      document.body.appendChild(fixture.nativeElement);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button.delete');
      expect(getComputedStyle(button).color).toBe('rgb(255, 255, 255)');
      const cell = fixture.nativeElement.querySelector('td');
      expect(getComputedStyle(cell).color).toBe(brand.id === 'emergency'
        ? 'rgb(41, 37, 36)' : 'rgba(255, 255, 255, 0.9)');
      notifications.openConfirmationDialog.and.returnValue(of(false));
      fixture.componentInstance.deleteOrganization({id: 'org', name: '<img src=x>'});
      expect(notifications.openConfirmationDialog.calls.mostRecent().args[0]).toContain('&lt;img src=x&gt;');
      fixture.destroy();
      fixture.nativeElement.remove();
    });

    it('paginates and handles non-empty organisations and list failures explicitly', () => {
      const fixture = TestBed.createComponent(AdminComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      component.changePage(1);
      expect(api.getUsers).toHaveBeenCalledWith(1);
      component.selectTab('organizations');
      expect(api.getOrganizations).toHaveBeenCalledWith(0);
      api.deleteOrganization.and.returnValue(throwError(() => ({status: 409})));
      component.deleteOrganization({id: 'org'});
      expect(notifications.openInfoDialog).toHaveBeenCalledWith('ADMIN_DASHBOARD.NOT_EMPTY', 'danger');
      api.getOrganizations.and.returnValue(throwError(() => new Error('Offline')));
      component.load();
      expect(component.m_sError).toBe('ADMIN_DASHBOARD.LOAD_ERROR');
      expect(component.m_bLoading).toBeFalse();
      expect(component.m_aoOrganizations).toEqual([]);
      fixture.destroy();
    });

    it('saves organisation area-creation permission and keeps the previous value on failure', () => {
      const fixture = TestBed.createComponent(AdminComponent);
      fixture.detectChanges();
      fixture.componentInstance.selectTab('organizations');
      fixture.detectChanges();
      const organization = fixture.componentInstance.m_aoOrganizations[0];
      const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
      expect(input.checked).toBeFalse();
      input.click();
      fixture.detectChanges();
      expect(api.updateAreaCreation).toHaveBeenCalledWith('org', true);
      expect(organization.canCreateArea).toBeTrue();
      expect(input.checked).toBeTrue();
      api.updateAreaCreation.and.returnValue(throwError(() => ({status: 500})));
      input.click();
      fixture.detectChanges();
      expect(api.updateAreaCreation).toHaveBeenCalledWith('org', false);
      expect(organization.canCreateArea).toBeTrue();
      expect(input.checked).toBeTrue();
      expect(notifications.openInfoDialog).toHaveBeenCalledWith('ADMIN_DASHBOARD.UPDATE_ERROR', 'danger');
      fixture.destroy();
    });
  });
}

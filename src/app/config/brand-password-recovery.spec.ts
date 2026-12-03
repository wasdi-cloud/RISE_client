import {TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {provideRouter} from '@angular/router';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TranslateModule} from '@ngx-translate/core';
import {of, throwError} from 'rxjs';
import {ForgetPasswordRequestComponent} from '../views/forget-password-request/forget-password-request.component';
import {RiseToolbarComponent} from '../components/rise-toolbar/rise-toolbar.component';
import {UserService} from '../services/api/user.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';

describe('Password recovery identity checks', () => {
  let users: jasmine.SpyObj<UserService>;
  let notifications: jasmine.SpyObj<NotificationsDialogsService>;
  beforeEach(async () => {
    users = jasmine.createSpyObj('UserService', ['forgetPassword']);
    users.forgetPassword.and.returnValue(of(undefined));
    notifications = jasmine.createSpyObj('Notifications', ['openInfoDialog']);
    await TestBed.configureTestingModule({
      imports: [ForgetPasswordRequestComponent, TranslateModule.forRoot()],
      providers: [
        provideRouter([]),
        {provide: UserService, useValue: users},
        {provide: NotificationsDialogsService, useValue: notifications},
      ],
    }).overrideComponent(ForgetPasswordRequestComponent, {
      remove: {imports: [RiseToolbarComponent]}, add: {schemas: [NO_ERRORS_SCHEMA]},
    }).compileComponents();
  });

  it('accepts a User ID or email in one field and rejects blank or malformed input', () => {
    const fixture = TestBed.createComponent(ForgetPasswordRequestComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('rise-text-input').length).toBe(1);
    const component = fixture.componentInstance;
    component.sendRequest();
    expect(component.m_bValidIdentifier).toBeFalse();
    component.m_sIdentifier = 'invalid@';
    component.sendRequest();
    expect(users.forgetPassword).not.toHaveBeenCalled();
    component.m_sIdentifier = ' user@example.test ';
    component.sendRequest();
    expect(users.forgetPassword).toHaveBeenCalledWith('user@example.test');
    expect(component.m_bRequestSent).toBeTrue();
    component.m_sIdentifier = ' test-user ';
    component.sendRequest();
    expect(users.forgetPassword).toHaveBeenCalledWith('test-user');
    fixture.destroy();
  });

  for (const status of [403, 409, 500, 0]) {
    it(`shows an explicit error and allows retry for status ${status}`, () => {
      const fixture = TestBed.createComponent(ForgetPasswordRequestComponent);
      const component = fixture.componentInstance;
      component.m_sIdentifier = 'user@example.test';
      users.forgetPassword.and.returnValue(throwError(() => ({status})));
      spyOn(console, 'error');
      component.sendRequest();
      expect(component.m_bRequestSent).toBeFalse();
      expect(component.m_bLoading).toBeFalse();
      expect(notifications.openInfoDialog).toHaveBeenCalledWith(
        status === 409 ? 'FORGET_PASSWORD_REQUEST.USER_ID_NEEDED'
          : status === 403 ? 'FORGET_PASSWORD_REQUEST.ACCOUNT_NOT_FOUND' : 'FORGET_PASSWORD_REQUEST.REQUEST_ERROR', 'danger');
      fixture.destroy();
    });
  }
});

describe('Password recovery API payload', () => {
  for (const identifier of ['test-user', 'user+test@example.test']) {
  it(`sends only the relevant query parameter for ${identifier}`, () => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    TestBed.inject(UserService).forgetPassword(identifier).subscribe();
    const http = TestBed.inject(HttpTestingController);
    const request = http.expectOne(req => req.url.endsWith('/usr/forget-password'));
    expect(request.request.method).toBe('POST');
    expect(request.request.params.keys()).toEqual([identifier.includes('@') ? 'email' : 'userId']);
    expect(request.request.params.get(identifier.includes('@') ? 'email' : 'userId')).toBe(identifier);
    request.flush(null);
    http.verify();
  });
  }
});

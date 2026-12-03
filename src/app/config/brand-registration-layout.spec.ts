import {TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {provideRouter} from '@angular/router';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {SignUpComponent} from '../views/sign-up/sign-up.component';
import {RiseToolbarComponent} from '../components/rise-toolbar/rise-toolbar.component';
import {AuthService} from '../services/api/auth.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';
import {BRAND_CONFIG, EMERGENCY_BRAND, RISE_BRAND} from './brand.config';

for (const brand of [RISE_BRAND, EMERGENCY_BRAND]) {
  describe(`${brand.id} registration layout`, () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [SignUpComponent, TranslateModule.forRoot(), NoopAnimationsModule],
        providers: [
          provideRouter([]),
          {provide: BRAND_CONFIG, useValue: brand},
          {provide: HttpClient, useValue: {get: () => of([])}},
          {provide: AuthService, useValue: {}},
          {provide: NotificationsDialogsService, useValue: {}},
        ],
      }).overrideComponent(SignUpComponent, {
        remove: {imports: [RiseToolbarComponent]},
        add: {schemas: [NO_ERRORS_SCHEMA]},
      }).compileComponents();
      const translate = TestBed.inject(TranslateService);
      translate.setTranslation('en', {REGISTER: {TITLE: 'Create an account'}});
      translate.use('en');
    });

    it('uses the neutral heading and aligns organisation fields with consistent spacing', () => {
      const fixture = TestBed.createComponent(SignUpComponent);
      document.body.appendChild(fixture.nativeElement);
      try {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Create an account');
        fixture.componentInstance.checkOrgInfo();
        fixture.componentInstance.setPage('organization');
        fixture.detectChanges();
        const rows: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.organization-field-row');
        expect(rows.length).toBe(2);
        for (const row of Array.from(rows)) {
          expect(getComputedStyle(row).gap).toBe('16px');
          const first = row.children[0].getBoundingClientRect();
          const second = row.children[1].getBoundingClientRect();
          expect(first.width).toBeCloseTo(second.width, 0);
          expect(first.top).toBeCloseTo(second.top, 0);
          expect(second.left - first.right).toBeCloseTo(16, 0);
          expect(second.right).toBeLessThanOrEqual(row.getBoundingClientRect().right + 1);
        }
        const address: HTMLElement = fixture.nativeElement.querySelector('.org-address-info');
        expect(getComputedStyle(address).gap).toBe('16px');
      } finally {
        fixture.destroy();
        fixture.nativeElement.remove();
      }
    });
  });
}

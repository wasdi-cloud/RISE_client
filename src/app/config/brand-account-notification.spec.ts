import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {TranslateModule} from '@ngx-translate/core';
import {of} from 'rxjs';
import {RiseUserMenuComponent} from '../components/rise-user-menu/rise-user-menu.component';
import {ConstantsService} from '../services/constants.service';
import {AuthService} from '../services/api/auth.service';
import {AreaService} from '../services/api/area.service';
import {UserService} from '../services/api/user.service';
import {MapService} from '../services/map.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';
import {UserRole} from '../models/UserRole';
import {BRAND_CONFIG, EMERGENCY_BRAND, RISE_BRAND} from './brand.config';

for (const brand of [RISE_BRAND, EMERGENCY_BRAND]) {
  describe(`${brand.id} account notification`, () => {
    beforeEach(async () => {
      const constants = new ConstantsService();
      constants.setUser({role: UserRole.ADMIN, userId: 'test'});
      await TestBed.configureTestingModule({
        imports: [RiseUserMenuComponent, TranslateModule.forRoot()],
        providers: [
          provideRouter([]),
          {provide: BRAND_CONFIG, useValue: brand},
          {provide: ConstantsService, useValue: constants},
          {provide: AreaService, useValue: {getAreaCount: () => of(0)}},
          ...[AuthService, UserService, MapService, NotificationsDialogsService]
            .map(provide => ({provide, useValue: {}})),
        ],
      }).compileComponents();
    });

    it('keeps the dot in the same position and size before opening, while open, and after closing', () => {
      const fixture = TestBed.createComponent(RiseUserMenuComponent);
      document.body.appendChild(fixture.nativeElement);
      try {
        fixture.detectChanges();
        const icon: HTMLElement = fixture.nativeElement.querySelector('.user-icon');
        const dot: HTMLElement = icon.querySelector('.notification-dot')!;
        const initial = dot.getBoundingClientRect();
        expect(initial.width).toBe(10);
        expect(initial.height).toBe(10);
        expect(getComputedStyle(dot).animationName).toContain('blink');
        for (const isOpen of [true, false]) {
          icon.click();
          fixture.detectChanges();
          expect(fixture.componentInstance.m_bShowDropdown).toBe(isOpen);
          const current: HTMLElement = icon.querySelector('.notification-dot-static')!;
          const rect = current.getBoundingClientRect();
          expect([rect.x, rect.y, rect.width, rect.height])
            .toEqual([initial.x, initial.y, initial.width, initial.height]);
          expect(getComputedStyle(current).animationName).toBe('none');
        }
        fixture.componentInstance.m_bHasArea = true;
        fixture.detectChanges();
        expect(icon.querySelector('.notification-dot-static')).toBeNull();
      } finally {
        fixture.destroy();
        fixture.nativeElement.remove();
      }
    });
  });
}

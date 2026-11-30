import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {TranslateModule} from '@ngx-translate/core';
import {PublicNavbarComponent} from '../components/public-navbar/public-navbar.component';
import {ConstantsService} from '../services/constants.service';
import {BRAND_CONFIG, EMERGENCY_BRAND, RISE_BRAND} from './brand.config';

for (const oBrand of [RISE_BRAND, EMERGENCY_BRAND]) {
  for (const bSubscriptions of [true, false]) {
    it(`${oBrand.id} public navigation uses branding independently of subscription setting ${bSubscriptions}`, async () => {
      await TestBed.configureTestingModule({
        imports: [PublicNavbarComponent, TranslateModule.forRoot()],
        providers: [provideRouter([]), {provide: BRAND_CONFIG, useValue: oBrand}],
      }).compileComponents();
      const oConstants = TestBed.inject(ConstantsService);
      oConstants.setUser({config: {activateSubscriptions: bSubscriptions}});
      const oFixture = TestBed.createComponent(PublicNavbarComponent);
      oFixture.detectChanges();
      const oHost: HTMLElement = oFixture.nativeElement;
      const getLinks = () => Array.from(oHost.querySelectorAll<HTMLAnchorElement>('.public-nav__links a'))
        .map(oLink => oLink.getAttribute('href'));
      expect(getLinks()).toEqual(oBrand.id === 'emergency'
        ? ['/'] : ['/', '/platform', '/impact-stories', '/pricing', '/about', '/contact']);
      expect(oHost.querySelector('.public-nav__cta')?.getAttribute('href')).toBe('/dashboard');
      expect(oHost.querySelector('.lang-selector__btn')).not.toBeNull();
      oHost.querySelector<HTMLButtonElement>('.public-nav__burger')!.click();
      oFixture.detectChanges();
      expect(oHost.querySelector('.public-nav__links')!.classList.contains('public-nav__links--open')).toBeTrue();
      expect(getLinks().length).toBe(oBrand.id === 'emergency' ? 1 : 6);
      oConstants.resetUser();
      oFixture.detectChanges();
      expect(oHost.querySelector('.public-nav__cta')?.getAttribute('href')).toBe('/login');
      oFixture.destroy();
    });
  }
}

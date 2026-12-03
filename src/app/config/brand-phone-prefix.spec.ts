import {TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {TranslateModule} from '@ngx-translate/core';
import {MatSelect} from '@angular/material/select';
import {By} from '@angular/platform-browser';
import {RiseNumberInputComponent} from '../components/rise-number-input/rise-number-input.component';
import {BRAND_CONFIG, EMERGENCY_BRAND, RISE_BRAND} from './brand.config';

for (const brand of [RISE_BRAND, EMERGENCY_BRAND]) {
  describe(`${brand.id} phone prefix selector`, () => {
    let previousBrand: string | null;
    beforeEach(async () => {
      previousBrand = document.documentElement.getAttribute('data-brand');
      document.documentElement.setAttribute('data-brand', brand.id);
      await TestBed.configureTestingModule({
        imports: [RiseNumberInputComponent, NoopAnimationsModule, TranslateModule.forRoot()],
        providers: [{provide: BRAND_CONFIG, useValue: brand}],
      }).compileComponents();
    });

    afterEach(() => {
      if (previousBrand === null) document.documentElement.removeAttribute('data-brand');
      else document.documentElement.setAttribute('data-brand', previousBrand);
    });

    it('shows the complete flag and prefix without clipping even in narrow phone fields', async () => {
      const fixture = TestBed.createComponent(RiseNumberInputComponent);
      fixture.componentRef.setInput('m_sType', 'phone');
      fixture.componentRef.setInput('m_sPhonePrefix', '+352');
      fixture.componentRef.setInput('m_sPhoneNumber', '123456');
      document.body.appendChild(fixture.nativeElement);
      try {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        const select = fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;
        const prefixChange = spyOn(fixture.componentInstance.m_sPhonePrefixChange, 'emit');
        const numberChange = spyOn(fixture.componentInstance.m_sPhoneNumberChange, 'emit');
        for (const width of [400, 220, 180]) {
          fixture.nativeElement.style.display = 'block';
          fixture.nativeElement.style.width = `${width}px`;
          const value: HTMLElement = fixture.nativeElement.querySelector('.phone-prefix-value');
          const trigger: HTMLElement = fixture.nativeElement.querySelector('.mat-mdc-select-value');
          const input: HTMLElement = fixture.nativeElement.querySelector('input');
          expect(value.textContent).toContain('+352');
          expect(value.textContent).toContain('🇱🇺');
          expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(trigger.getBoundingClientRect().right);
          expect(input.getBoundingClientRect().width).toBeGreaterThan(30);
          expect(input.getBoundingClientRect().right).toBeLessThanOrEqual(fixture.nativeElement.getBoundingClientRect().right + 1);
        }
        select.open();
        fixture.detectChanges();
        await fixture.whenStable();
        const us = select.options.find(option => option.value.country === 'US');
        expect(us).toBeDefined();
        expect(us!.viewValue).toContain('🇺🇸');
        expect(us!.viewValue).toContain('United States');
        expect(us!.viewValue).toContain('+1');
        const usOption = Array.from(document.querySelectorAll<HTMLElement>('mat-option'))
          .find(option => option.textContent?.includes('United States'));
        if (!usOption) throw new Error('Missing United States option');
        usOption.click();
        fixture.detectChanges();
        expect(prefixChange).toHaveBeenCalledWith('+1');
        expect(numberChange).toHaveBeenCalledWith('123456');
        expect(fixture.nativeElement.querySelector('.phone-prefix-value').textContent).toContain('🇺🇸');
        fixture.componentRef.setInput('m_sPhoneNumber', '654321');
        fixture.componentRef.setInput('m_sPhonePrefix', '+1');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.phone-prefix-value').textContent).toContain('🇺🇸');
        fixture.componentRef.setInput('m_sPhonePrefix', '+216');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.phone-prefix-value').textContent).toContain('🇹🇳');
        expect(fixture.nativeElement.querySelector('.phone-prefix-value').textContent).toContain('+216');
        fixture.componentRef.setInput('m_bReadonly', true);
        fixture.detectChanges();
        expect(select.disabled).toBeTrue();
        expect(fixture.nativeElement.querySelector('input').readOnly).toBeTrue();
      } finally {
        fixture.destroy();
        fixture.nativeElement.remove();
      }
    });

    it('retains the plain number input without a prefix selector', () => {
      const fixture = TestBed.createComponent(RiseNumberInputComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
      expect(fixture.nativeElement.querySelector('input').type).toBe('number');
      fixture.destroy();
    });
  });
}

import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {FormsModule} from "@angular/forms";
import {NgForOf, NgIf} from "@angular/common";
import {TranslateModule} from "@ngx-translate/core";
import { ChangeDetectorRef } from '@angular/core';
import {MatSelectModule} from '@angular/material/select';

interface CountryPrefix {
  code: string;
  name: string;
  country: string;
}

@Component({
  selector: 'rise-number-input',
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    TranslateModule,
    NgForOf,
    MatSelectModule,

  ],
  templateUrl: './rise-number-input.component.html',
  styleUrl: './rise-number-input.component.css'
})
export class RiseNumberInputComponent implements OnInit,OnChanges {

  constructor(private m_oChangeDetectorReference: ChangeDetectorRef) {}

  @Input() m_sName: string;
  @Input() m_sLocalizationKey: string = '';
  @Input() m_sType?: 'number' | 'phone' = 'number';

  /**
   * Is this input part of a validator (i.e., checking two inputs are the same)
   */
  @Input() m_bIsValidatorInput?: boolean = false;

  /**
   * Is the input valid?
   */
  @Input() m_bIsValid: boolean = true;

  @Input() m_sPhonePrefix: string = '+1';
  @Output() m_sPhonePrefixChange = new EventEmitter<string>();

  @Input() m_sPhoneNumber: string = '';
  @Output() m_sPhoneNumberChange = new EventEmitter<string>();

// Optional for type='number'
  @Input() m_sInputText: string = '';
  @Output() m_sInputTextChange = new EventEmitter<string>();


  @Input() m_sErrorText?: string = 'The input was not valid';

  @Input() m_bHasIcon: boolean = false;

  @Input() m_sIcon: string = 'search';

  @Input() m_bHasTitle?: boolean = false;

  @Input() m_bRequired?: boolean = false;

  @Input() m_bReadonly?: boolean = false;

// Phone-specific
  m_sPhoneInput: string = '';
  m_sCountryPrefix: string = '+1';

  m_aoCountryPrefixes = [
    { code: '+93', name: 'Afghanistan', country: 'AF' },
    { code: '+355', name: 'Albania', country: 'AL' },
    { code: '+213', name: 'Algeria', country: 'DZ' },
    { code: '+376', name: 'Andorra', country: 'AD' },
    { code: '+244', name: 'Angola', country: 'AO' },
    { code: '+61', name: 'Australia', country: 'AU' },
    { code: '+43', name: 'Austria', country: 'AT' },
    { code: '+32', name: 'Belgium', country: 'BE' },
    { code: '+229', name: 'Benin', country: 'BJ' },
    { code: '+267', name: 'Botswana', country: 'BW' },
    { code: '+55', name: 'Brazil', country: 'BR' },
    { code: '+359', name: 'Bulgaria', country: 'BG' },
    { code: '+226', name: 'Burkina Faso', country: 'BF' },
    { code: '+257', name: 'Burundi', country: 'BI' },
    { code: '+237', name: 'Cameroon', country: 'CM' },
    { code: '+1', name: 'Canada', country: 'CA' },
    { code: '+238', name: 'Cape Verde', country: 'CV' },
    { code: '+86', name: 'China', country: 'CN' },
    { code: '+269', name: 'Comoros', country: 'KM' },
    { code: '+242', name: 'Congo (Brazzaville)', country: 'CG' },
    { code: '+243', name: 'Congo (Kinshasa)', country: 'CD' },
    { code: '+420', name: 'Czech Republic', country: 'CZ' },
    { code: '+45', name: 'Denmark', country: 'DK' },
    { code: '+253', name: 'Djibouti', country: 'DJ' },
    { code: '+20', name: 'Egypt', country: 'EG' },
    { code: '+372', name: 'Estonia', country: 'EE' },
    { code: '+251', name: 'Ethiopia', country: 'ET' },
    { code: '+358', name: 'Finland', country: 'FI' },
    { code: '+33', name: 'France', country: 'FR' },
    { code: '+39', name: 'Italy', country: 'IT' },
    { code: '+220', name: 'Gambia', country: 'GM' },
    { code: '+49', name: 'Germany', country: 'DE' },
    { code: '+233', name: 'Ghana', country: 'GH' },
    { code: '+30', name: 'Greece', country: 'GR' },
    { code: '+224', name: 'Guinea', country: 'GN' },
    { code: '+245', name: 'Guinea-Bissau', country: 'GW' },
    { code: '+36', name: 'Hungary', country: 'HU' },
    { code: '+91', name: 'India', country: 'IN' },
    { code: '+81', name: 'Japan', country: 'JP' },
    { code: '+254', name: 'Kenya', country: 'KE' },
    { code: '+371', name: 'Latvia', country: 'LV' },
    { code: '+370', name: 'Lithuania', country: 'LT' },
    { code: '+352', name: 'Luxembourg', country: 'LU' },
    { code: '+261', name: 'Madagascar', country: 'MG' },
    { code: '+265', name: 'Malawi', country: 'MW' },
    { code: '+223', name: 'Mali', country: 'ML' },
    { code: '+230', name: 'Mauritius', country: 'MU' },
    { code: '+212', name: 'Morocco', country: 'MA' },
    { code: '+258', name: 'Mozambique', country: 'MZ' },
    { code: '+31', name: 'Netherlands', country: 'NL' },
    { code: '+64', name: 'New Zealand', country: 'NZ' },
    { code: '+227', name: 'Niger', country: 'NE' },
    { code: '+234', name: 'Nigeria', country: 'NG' },
    { code: '+47', name: 'Norway', country: 'NO' },
    { code: '+48', name: 'Poland', country: 'PL' },
    { code: '+351', name: 'Portugal', country: 'PT' },
    { code: '+7', name: 'Russia', country: 'RU' },
    { code: '+250', name: 'Rwanda', country: 'RW' },
    { code: '+221', name: 'Senegal', country: 'SN' },
    { code: '+381', name: 'Serbia', country: 'RS' },
    { code: '+248', name: 'Seychelles', country: 'SC' },
    { code: '+232', name: 'Sierra Leone', country: 'SL' },
    { code: '+421', name: 'Slovakia', country: 'SK' },
    { code: '+386', name: 'Slovenia', country: 'SI' },
    { code: '+27', name: 'South Africa', country: 'ZA' },
    { code: '+82', name: 'South Korea', country: 'KR' },
    { code: '+34', name: 'Spain', country: 'ES' },
    { code: '+249', name: 'Sudan', country: 'SD' },
    { code: '+46', name: 'Sweden', country: 'SE' },
    { code: '+41', name: 'Switzerland', country: 'CH' },
    { code: '+255', name: 'Tanzania', country: 'TZ' },
    { code: '+228', name: 'Togo', country: 'TG' },
    { code: '+216', name: 'Tunisia', country: 'TN' },
    { code: '+90', name: 'Turkey', country: 'TR' },
    { code: '+256', name: 'Uganda', country: 'UG' },
    { code: '+44', name: 'United Kingdom', country: 'GB' },
    { code: '+1', name: 'United States', country: 'US' },
    { code: '+260', name: 'Zambia', country: 'ZM' },
    { code: '+263', name: 'Zimbabwe', country: 'ZW' }
  ].map(prefix => ({
    ...prefix,
    flag: String.fromCodePoint(...Array.from(prefix.country, letter => 127397 + letter.charCodeAt(0))),
  }));

  m_oSelectedPrefix = this.m_aoCountryPrefixes.find(prefix => prefix.code === this.m_sCountryPrefix);

  ngOnInit(): void {
    this.syncPhoneValues();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.m_sType === 'phone') {
      this.syncPhoneValues();
    }
  }

  private syncPhoneValues(): void {
    if (this.m_sPhonePrefix) {
      this.m_sCountryPrefix = this.m_sPhonePrefix;
    }
    if (this.m_oSelectedPrefix?.code !== this.m_sCountryPrefix) {
      this.m_oSelectedPrefix = this.m_aoCountryPrefixes.find(prefix => prefix.code === this.m_sCountryPrefix);
    }
    if (this.m_sPhoneNumber) {
      this.m_sPhoneInput = this.m_sPhoneNumber;
    }

    this.m_oChangeDetectorReference.detectChanges();
  }

  onInputChange(): void {
    this.m_sPhonePrefixChange.emit(this.m_sCountryPrefix);
    this.m_sPhoneNumberChange.emit(this.m_sPhoneInput.trim());
  }

  onPrefixChange(oPrefix: CountryPrefix): void {
    this.m_sCountryPrefix = oPrefix.code;
    this.onInputChange();
  }

  onNumberKeyPress(event: KeyboardEvent): void {
    const charCode = event.key;
    if (!/^\d$/.test(charCode)) {
      event.preventDefault();
    }
  }

  onNumberPaste(event: ClipboardEvent): void {
    const pastedText = event.clipboardData?.getData('text') ?? '';
    if (!/^\d+$/.test(pastedText)) {
      event.preventDefault();
    }
  }


}

import {RiseViewModel} from './RiseViewModel';

export class OrganizationViewModel extends RiseViewModel {
  /**
   * Default Id
   */
  id?: string;
  canCreateArea?: boolean;

  name: string;

  type: string;

  phone: string;

  country: string;

  city: string;

  street: string;

  number: string;

  postalCode: string;

  vat?: string;

  creationDate?: number;

  internationalPrefix:string
}

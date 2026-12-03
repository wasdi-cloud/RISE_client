import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {ConstantsService} from '../constants.service';

export interface AdminUser {
  id: string;
  userId?: string;
  email?: string;
  name?: string;
  surname?: string;
  role?: string;
  organizationId?: string;
}

export interface AdminOrganization {
  id: string;
  name?: string;
  country?: string;
  city?: string;
  canCreateArea?: boolean;
}

export interface AdminPage<T> {
  items: T[];
  total: number;
}

@Injectable({providedIn: 'root'})
export class AdminService {
  constructor(private m_oHttp: HttpClient, private m_oConstants: ConstantsService) {}

  getUsers(iPage: number) {
    return this.m_oHttp.get<AdminPage<AdminUser>>(`${this.m_oConstants.getAPIURL()}/admin/users`,
      {params: {page: iPage, pageSize: 25}});
  }

  getOrganizations(iPage: number) {
    return this.m_oHttp.get<AdminPage<AdminOrganization>>(`${this.m_oConstants.getAPIURL()}/admin/organizations`,
      {params: {page: iPage, pageSize: 25}});
  }

  deleteUser(sId: string) {
    return this.m_oHttp.delete<void>(`${this.m_oConstants.getAPIURL()}/admin/users/${encodeURIComponent(sId)}`);
  }

  deleteOrganization(sId: string) {
    return this.m_oHttp.delete<void>(`${this.m_oConstants.getAPIURL()}/admin/organizations/${encodeURIComponent(sId)}`);
  }

  updateAreaCreation(sId: string, bCanCreateArea: boolean) {
    return this.m_oHttp.put<void>(
      `${this.m_oConstants.getAPIURL()}/admin/organizations/${encodeURIComponent(sId)}/area-creation`,
      {canCreateArea: bCanCreateArea});
  }
}

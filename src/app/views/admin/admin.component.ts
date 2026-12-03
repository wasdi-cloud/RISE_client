import {Component, OnDestroy, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {finalize, Subject, takeUntil} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {AdminOrganization, AdminService, AdminUser} from '../../services/api/admin.service';
import {NotificationsDialogsService} from '../../services/notifications-dialogs.service';

@Component({
  selector: 'rise-admin',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent implements OnInit, OnDestroy {
  m_sTab: 'users' | 'organizations' = 'users';
  m_aoUsers: AdminUser[] = [];
  m_aoOrganizations: AdminOrganization[] = [];
  m_iPage = 0;
  m_iTotal = 0;
  m_bLoading = false;
  m_bDeleting = false;
  m_sError = '';
  private readonly m_oDestroy$ = new Subject<void>();

  constructor(
    private m_oAdmin: AdminService,
    private m_oNotifications: NotificationsDialogsService,
    private m_oTranslate: TranslateService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  get m_iTotalPages(): number {
    return Math.max(1, Math.ceil(this.m_iTotal / 25));
  }

  ngOnDestroy(): void {
    this.m_oDestroy$.next();
    this.m_oDestroy$.complete();
  }

  selectTab(sTab: 'users' | 'organizations'): void {
    if (this.m_bLoading || this.m_bDeleting) return;
    this.m_sTab = sTab;
    this.m_iPage = 0;
    this.load();
  }

  changePage(iDelta: number): void {
    if (this.m_bLoading || this.m_bDeleting) return;
    this.m_iPage += iDelta;
    this.load();
  }

  load(): void {
    this.m_bLoading = true;
    this.m_sError = '';
    this.m_aoUsers = [];
    this.m_aoOrganizations = [];
    if (this.m_sTab === 'users') {
      this.m_oAdmin.getUsers(this.m_iPage).pipe(takeUntil(this.m_oDestroy$), finalize(() => this.m_bLoading = false)).subscribe({
        next: oPage => { this.m_aoUsers = oPage.items; this.m_iTotal = oPage.total; },
        error: () => this.m_sError = 'ADMIN_DASHBOARD.LOAD_ERROR',
      });
    } else {
      this.m_oAdmin.getOrganizations(this.m_iPage).pipe(takeUntil(this.m_oDestroy$), finalize(() => this.m_bLoading = false)).subscribe({
        next: oPage => { this.m_aoOrganizations = oPage.items; this.m_iTotal = oPage.total; },
        error: () => this.m_sError = 'ADMIN_DASHBOARD.LOAD_ERROR',
      });
    }
  }

  deleteUser(oUser: AdminUser): void {
    if (oUser.role === 'RISE_ADMIN') return;
    this.confirmDelete(oUser.id, true, oUser.email || oUser.userId || oUser.id);
  }

  deleteOrganization(oOrganization: AdminOrganization): void {
    this.confirmDelete(oOrganization.id, false, oOrganization.name || oOrganization.id);
  }

  updateAreaCreation(oOrganization: AdminOrganization, oInput: HTMLInputElement): void {
    const bCanCreateArea = oInput.checked;
    oInput.checked = oOrganization.canCreateArea === true;
    if (this.m_bLoading || this.m_bDeleting) return;
    this.m_bDeleting = true;
    this.m_oAdmin.updateAreaCreation(oOrganization.id, bCanCreateArea)
      .pipe(takeUntil(this.m_oDestroy$), finalize(() => this.m_bDeleting = false)).subscribe({
        next: () => { oOrganization.canCreateArea = bCanCreateArea; oInput.checked = bCanCreateArea; },
        error: () => this.m_oNotifications.openInfoDialog(
          this.m_oTranslate.instant('ADMIN_DASHBOARD.UPDATE_ERROR'), 'danger'),
      });
  }

  private confirmDelete(sId: string, bUser: boolean, sLabel: string): void {
    if (this.m_bDeleting || this.m_bLoading) return;
    this.m_bDeleting = true;
    const sSafeLabel = sLabel.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    this.m_oNotifications.openConfirmationDialog(
      this.m_oTranslate.instant(bUser ? 'ADMIN_DASHBOARD.CONFIRM_USER' : 'ADMIN_DASHBOARD.CONFIRM_ORGANIZATION')
        + '<br>' + sSafeLabel, 'danger',
    ).pipe(takeUntil(this.m_oDestroy$)).subscribe(bConfirmed => {
      if (!bConfirmed) {
        this.m_bDeleting = false;
        return;
      }
      const oRequest = bUser ? this.m_oAdmin.deleteUser(sId) : this.m_oAdmin.deleteOrganization(sId);
      oRequest.pipe(takeUntil(this.m_oDestroy$), finalize(() => this.m_bDeleting = false)).subscribe({
        next: () => {
          if (this.m_iPage > 0 && (bUser ? this.m_aoUsers.length : this.m_aoOrganizations.length) === 1) this.m_iPage--;
          this.load();
        },
        error: (oError: HttpErrorResponse) => this.m_oNotifications.openInfoDialog(
          this.m_oTranslate.instant(oError.status === 409
            ? 'ADMIN_DASHBOARD.NOT_EMPTY' : 'ADMIN_DASHBOARD.DELETE_ERROR'), 'danger'),
      });
    });
  }
}

import {Component, OnDestroy} from '@angular/core';
import {RiseButtonComponent} from "../../components/rise-button/rise-button.component";
import {RiseToolbarComponent} from "../../components/rise-toolbar/rise-toolbar.component";
import {RiseTextInputComponent} from "../../components/rise-text-input/rise-text-input.component";
import {NgIf} from "@angular/common";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Router} from "@angular/router";
import {UserService} from "../../services/api/user.service";
import {NotificationsDialogsService} from "../../services/notifications-dialogs.service";
import {finalize, Subject, takeUntil} from "rxjs";

@Component({
  selector: 'app-forget-password-request',
  standalone: true,
  imports: [
    RiseButtonComponent,
    RiseToolbarComponent,
    RiseTextInputComponent,
    NgIf,
    TranslateModule
  ],
  templateUrl: './forget-password-request.component.html',
  styleUrl: './forget-password-request.component.css'
})
export class ForgetPasswordRequestComponent implements OnDestroy {
  m_sIdentifier: string = '';
  m_bLoading = false;
  m_bValidIdentifier: boolean = true;
  m_sErrorInput: string = 'FORGET_PASSWORD_REQUEST.IDENTIFIER_REQUIRED';
  m_bRequestSent = false;
  private m_oDestroy$: Subject<void> = new Subject<void>();

  constructor(
    private m_oRouter: Router,
    private m_oUserService: UserService,
    private m_oNotificationService: NotificationsDialogsService,
    private m_oTranslate: TranslateService,
  ) {

  }

  ngOnDestroy() {
    this.m_oDestroy$.next();
    this.m_oDestroy$.complete();
  }

  sendRequest() {
    if (this.m_bLoading) return;
    const sIdentifier = this.m_sIdentifier.trim();
    this.m_bValidIdentifier = !!sIdentifier &&
      (!sIdentifier.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sIdentifier));
    if (this.m_bValidIdentifier) {
      this.m_bLoading = true;
      this.m_oUserService.forgetPassword(sIdentifier)
        .pipe(takeUntil(this.m_oDestroy$), finalize(() => this.m_bLoading = false)).subscribe({
        next: (oResponse) => {
          this.m_bRequestSent = true;
        },
        error: (oError) => {
          console.error('Password recovery request failed', oError);
          const sKey = oError.status === 409 ? 'FORGET_PASSWORD_REQUEST.USER_ID_NEEDED'
            : oError.status === 403 ? 'FORGET_PASSWORD_REQUEST.ACCOUNT_NOT_FOUND'
              : 'FORGET_PASSWORD_REQUEST.REQUEST_ERROR';
          this.m_oNotificationService.openInfoDialog(this.m_oTranslate.instant(sKey), 'danger');
        }
      })
    }

  }

  goBackToLogin() {
    this.m_oRouter.navigateByUrl('/')
  }
}

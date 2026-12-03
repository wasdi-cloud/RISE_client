import {HttpClient} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Router} from '@angular/router';
import {TranslateModule} from '@ngx-translate/core';
import {of, Subject, throwError} from 'rxjs';
import {AreaService} from '../services/api/area.service';
import {MapAPIService} from '../services/api/map.service';
import {MapParametersService} from '../services/api/map-parameters.service';
import {PluginService} from '../services/api/plugin.service';
import {SubscriptionService} from '../services/api/subscription.service';
import {UserService} from '../services/api/user.service';
import {ConstantsService} from '../services/constants.service';
import {JsonEditorService} from '../services/json-editor.service';
import {MapService} from '../services/map.service';
import {NotificationsDialogsService} from '../services/notifications-dialogs.service';
import {AreaInfoComponent} from '../views/area-of-operations/area-info/area-info.component';
import {AreaOfOperationsComponent} from '../views/area-of-operations/area-of-operations.component';
import {CreateAreaOfOperationComponent} from '../views/create-area-of-operation/create-area-of-operation.component';
import {environment} from '../../environments/environments';

describe('Area creation subscription configuration', () => {
  let oConstants: ConstantsService;
  let oArea: jasmine.SpyObj<AreaService>;
  let oSubscriptions: jasmine.SpyObj<SubscriptionService>;
  let oNotifications: jasmine.SpyObj<NotificationsDialogsService>;
  let oDialogRef: {close: jasmine.Spy};

  beforeEach(async () => {
    oConstants = new ConstantsService();
    oArea = jasmine.createSpyObj('AreaService', ['canUserAddArea', 'canAreaSupportArchive', 'addArea', 'getAreaList']);
    oArea.canUserAddArea.and.returnValue(of({canAdd: true, archiveSupported: true}));
    oArea.canAreaSupportArchive.and.returnValue(of(true));
    oArea.addArea.and.returnValue(of({}));
    oArea.getAreaList.and.returnValue(of([]));
    oSubscriptions = jasmine.createSpyObj('SubscriptionService', [
      'getSubscriptionsAvailable', 'getSubscriptionsList', 'getSubscriptionTypes', 'getSubscriptionPrice',
    ]);
    oSubscriptions.getSubscriptionsAvailable.and.returnValue(of([]));
    oSubscriptions.getSubscriptionsList.and.returnValue(of([]));
    oSubscriptions.getSubscriptionTypes.and.returnValue(of([]));
    oNotifications = jasmine.createSpyObj('NotificationsDialogsService', ['openInfoDialog', 'openSnackBar', 'openConfirmationDialog']);
    oDialogRef = {close: jasmine.createSpy('close')};

    await TestBed.configureTestingModule({
      imports: [AreaInfoComponent, AreaOfOperationsComponent, CreateAreaOfOperationComponent, TranslateModule.forRoot()],
      providers: [
        {provide: ConstantsService, useValue: oConstants},
        {provide: AreaService, useValue: oArea},
        {provide: SubscriptionService, useValue: oSubscriptions},
        {provide: NotificationsDialogsService, useValue: oNotifications},
        {provide: PluginService, useValue: {getPluginsList: () => of([{id: 'flood', name: 'Flood'}])}},
        {provide: MAT_DIALOG_DATA, useValue: {isNew: true, bbox: 'bounds', markerCoordinates: 'point'}},
        {provide: MatDialogRef, useValue: oDialogRef},
        {provide: MapService, useValue: {clearPreviousDrawings: jasmine.createSpy()}},
        ...[HttpClient, MatDialog, MapAPIService, MapParametersService, JsonEditorService, UserService, Router]
          .map(provide => ({provide, useValue: {}})),
      ],
    })
      .overrideComponent(AreaInfoComponent, {set: {template: '', imports: []}})
      .overrideComponent(AreaOfOperationsComponent, {set: {template: '', imports: []}})
      .overrideComponent(CreateAreaOfOperationComponent, {set: {template: '', imports: []}})
      .compileComponents();
  });

  function setSubscriptions(bActive: boolean): void {
    oConstants.setUser({organizationId: 'org', config: {activateSubscriptions: bActive}});
  }

  for (const active of [true, false]) {
    it(`blocks organisation-denied creation without checkout when subscriptions are ${active}`, () => {
      setSubscriptions(active);
      oArea.canUserAddArea.and.returnValue(throwError(() => ({
        status: 403, error: {errorStringCodes: ['ERROR_API_ORG_AREA_CREATION_DISABLED']},
      })));
      const fixture = TestBed.createComponent(AreaInfoComponent);
      fixture.detectChanges();
      fixture.componentInstance.m_oArea.name = 'Blocked area';
      fixture.componentInstance.saveAreaOfOperation();
      expect(oArea.addArea).not.toHaveBeenCalled();
      expect(oSubscriptions.getSubscriptionsAvailable).not.toHaveBeenCalled();
      expect(fixture.componentInstance.m_bShowFastCheckout).toBeFalse();
      expect(oNotifications.openInfoDialog).toHaveBeenCalledWith('ADMIN_DASHBOARD.AREA_CREATION_DISABLED', 'danger');
      fixture.destroy();
    });
  }

  it('creates an area without selecting or buying a subscription when disabled', () => {
    setSubscriptions(false);
    const oFixture = TestBed.createComponent(AreaInfoComponent);
    oFixture.detectChanges();
    const oComponent = oFixture.componentInstance;
    expect(oArea.canUserAddArea).toHaveBeenCalled();
    expect(oArea.canAreaSupportArchive).toHaveBeenCalled();
    expect(oComponent.m_bIsSupportArchiveArea).toBeTrue();
    expect(oSubscriptions.getSubscriptionsAvailable).not.toHaveBeenCalled();
    expect(oComponent.m_bShowFastCheckout).toBeFalse();
    oComponent.m_oArea.name = 'Test area';
    oComponent.m_bSupportArchiveToggle = true;
    oComponent.saveAreaOfOperation();
    expect(oArea.addArea).toHaveBeenCalledWith(jasmine.objectContaining({
      name: 'Test area', plugins: ['flood'], supportArchive: true,
    }));
    expect(oArea.addArea.calls.mostRecent().args[0].subscriptionId).toBeUndefined();
    expect(oDialogRef.close).toHaveBeenCalledWith(true);
    oFixture.destroy();
  });

  it('shows an error rather than checkout when an area eligibility or save request fails', () => {
    setSubscriptions(false);
    oArea.canUserAddArea.and.returnValue(throwError(() => ({status: 403})));
    const oFixture = TestBed.createComponent(AreaInfoComponent);
    oFixture.detectChanges();
    const oComponent = oFixture.componentInstance;
    expect(oNotifications.openInfoDialog).toHaveBeenCalled();
    oComponent.m_oArea.name = 'Test area';
    oComponent.saveAreaOfOperation();
    expect(oArea.addArea).not.toHaveBeenCalled();
    expect(oComponent.m_bShowFastCheckout).toBeFalse();
    oFixture.destroy();

    oNotifications.openInfoDialog.calls.reset();
    oArea.canUserAddArea.and.returnValue(of({canAdd: true}));
    oArea.addArea.and.returnValue(throwError(() => ({error: {errorStringCodes: ['ERROR_API_NO_VALID_SUBSCRIPTION']}})));
    const oSecond = TestBed.createComponent(AreaInfoComponent);
    oSecond.detectChanges();
    oSecond.componentInstance.m_oArea.name = 'Test area';
    oSecond.componentInstance.saveAreaOfOperation();
    expect(oNotifications.openInfoDialog).toHaveBeenCalled();
    expect(oSecond.componentInstance.m_bShowFastCheckout).toBeFalse();
    oSecond.destroy();
  });

  it('preserves selected-subscription creation and checkout when enabled', () => {
    setSubscriptions(true);
    oSubscriptions.getSubscriptionsAvailable.and.returnValue(of([{id: 'sub', valid: true}]));
    const oFixture = TestBed.createComponent(AreaInfoComponent);
    oFixture.detectChanges();
    oFixture.componentInstance.m_oArea.name = 'Test area';
    oFixture.componentInstance.saveAreaOfOperation();
    expect(oArea.addArea).toHaveBeenCalledWith(jasmine.objectContaining({subscriptionId: 'sub'}));
    oFixture.destroy();

    oSubscriptions.getSubscriptionsAvailable.and.returnValue(of([]));
    const oSecond = TestBed.createComponent(AreaInfoComponent);
    oSecond.detectChanges();
    expect(oSecond.componentInstance.m_bShowFastCheckout).toBeTrue();
    expect(oSubscriptions.getSubscriptionTypes).toHaveBeenCalled();
    oSecond.destroy();
  });

  it('skips the subscription warning on the account area list only when disabled', () => {
    setSubscriptions(false);
    const oFixture = TestBed.createComponent(AreaOfOperationsComponent);
    oFixture.detectChanges();
    expect(oSubscriptions.getSubscriptionsList).not.toHaveBeenCalled();
    expect(oFixture.componentInstance.m_bShouldBuySub).toBeFalse();
    oFixture.componentInstance.toggleShowNew(true);
    expect(oFixture.componentInstance.m_bShowNewArea).toBeTrue();
    oFixture.destroy();

    setSubscriptions(true);
    const oSecond = TestBed.createComponent(AreaOfOperationsComponent);
    oSecond.detectChanges();
    expect(oSubscriptions.getSubscriptionsList).toHaveBeenCalledWith(true);
    expect(oSecond.componentInstance.m_bShouldBuySub).toBeTrue();
    oSecond.destroy();
  });

  it('only removes the test-edition area limit when subscriptions are disabled', () => {
    const bPrevious = environment.isTestEnvironment;
    environment.isTestEnvironment = true;
    try {
      setSubscriptions(false);
      const oFixture = TestBed.createComponent(AreaOfOperationsComponent);
      oFixture.componentInstance.m_aoAreasOfOperations = [{name: 'Existing'}];
      expect(oFixture.componentInstance.canCreateArea()).toBeTrue();
      setSubscriptions(true);
      expect(oFixture.componentInstance.canCreateArea()).toBeFalse();
      expect(oNotifications.openSnackBar).toHaveBeenCalled();
      oFixture.destroy();
    } finally {
      environment.isTestEnvironment = bPrevious;
    }
  });

  it('saves an account area without a subscription when disabled', () => {
    setSubscriptions(false);
    const oFixture = TestBed.createComponent(CreateAreaOfOperationComponent);
    const oComponent = oFixture.componentInstance;
    oComponent.m_oAreaOfOperation = {name: 'Test area', supportArchive: true};
    const oExit = spyOn(oComponent.m_oExitPage, 'emit');
    oComponent['saveAreaOfOperation']();
    expect(oArea.addArea).toHaveBeenCalledWith(jasmine.objectContaining({
      name: 'Test area', supportArchive: true,
    }));
    expect(oArea.addArea.calls.mostRecent().args[0].subscriptionId).toBeUndefined();
    expect(oExit).toHaveBeenCalledWith(false);
    expect(oNotifications.openConfirmationDialog).not.toHaveBeenCalled();
    oFixture.destroy();
  });

  it('does not open a purchase prompt on the account form when subscriptions are disabled', () => {
    setSubscriptions(false);
    oArea.addArea.and.returnValue(throwError(() => ({error: {errorStringCodes: ['ERROR_API_NO_VALID_SUBSCRIPTION']}})));
    const oFixture = TestBed.createComponent(CreateAreaOfOperationComponent);
    oFixture.componentInstance['saveAreaOfOperation']();
    expect(oNotifications.openConfirmationDialog).not.toHaveBeenCalled();
    expect(oNotifications.openInfoDialog).toHaveBeenCalled();
    oFixture.destroy();

    setSubscriptions(true);
    oNotifications.openConfirmationDialog.and.returnValue(new Subject<boolean>());
    const oSecond = TestBed.createComponent(CreateAreaOfOperationComponent);
    oSecond.componentInstance['saveAreaOfOperation']();
    expect(oNotifications.openConfirmationDialog).toHaveBeenCalled();
    oSecond.destroy();
  });
});

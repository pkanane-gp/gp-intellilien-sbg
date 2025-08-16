import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApprovalsManagementComponent } from './approvals-management.component';

describe('ApprovalsManagementComponent', () => {
  let component: ApprovalsManagementComponent;
  let fixture: ComponentFixture<ApprovalsManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApprovalsManagementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ApprovalsManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MerchantsManagementComponent } from './merchants-management.component';

describe('MerchantsManagementComponent', () => {
  let component: MerchantsManagementComponent;
  let fixture: ComponentFixture<MerchantsManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MerchantsManagementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MerchantsManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

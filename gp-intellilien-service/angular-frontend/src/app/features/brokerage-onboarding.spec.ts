import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrokerageOnboarding } from './brokerage-onboarding';

describe('BrokerageOnboarding', () => {
  let component: BrokerageOnboarding;
  let fixture: ComponentFixture<BrokerageOnboarding>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrokerageOnboarding],
    }).compileComponents();

    fixture = TestBed.createComponent(BrokerageOnboarding);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
